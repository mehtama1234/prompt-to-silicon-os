"use client";

import { useCallback, useEffect, useState } from "react";
import { Accent, TitleBlock } from "@/components/Chrome";
import {
  calibrateTelemetry,
  ingestRawTelemetry,
  runPipeline,
  type PipelineSimulateRequest,
  type PipelineSimulateResponse,
  type TelemetryCalibrateRequest,
  type TelemetryCalibrateResponse,
  type TelemetryFormatHint,
  type TelemetryIngestRequest,
  type TelemetryIngestResponse,
  type TelemetrySourceKind,
} from "@/lib/api";

const INITIAL_PIPELINE: PipelineSimulateRequest = {
  qps: 24,
  prompt_tokens: 4096,
  kv_hit_rate: 0.35,
  mode: "disaggregated_xpyd",
  slm_share_pct: 65,
  quant_bits: 4,
  eagle_alpha: 0.78,
  link_gbps: 400,
  buffer_bdp: 4,
  rtt_ms: 0.4,
  kv_gb: 2.4,
  rpki_enabled: true,
  slo_ttft_ms: 250,
  slo_tpot_ms: 35,
};

const INITIAL_OBSERVED = {
  observed_ttft_ms: 142.0,
  observed_tpot_ms: 21.5,
  observed_gpu_util_pct: 74.0,
  observed_rdma_gbps: 312.0,
  source_kind: "vllm_trace" as TelemetrySourceKind,
  cluster_label: "h100-sxm-pod04-rocev2",
};

function verdictTone(verdict: string): "ok" | "warn" | "err" {
  const v = verdict.toUpperCase();
  if (v.includes("PASS") || v.includes("MET") || v.includes("OK") || v.includes("WITHIN")) {
    return "ok";
  }
  if (v.includes("WARN") || v.includes("MARGINAL") || v.includes("RISK")) {
    return "warn";
  }
  return "err";
}

function calibrationTone(status: string): "ok" | "err" {
  return status.toUpperCase().includes("WITHIN") ? "ok" : "err";
}

function normalizeLayerKey(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, "");
}

const INPUT_STYLE: React.CSSProperties = {
  font: "400 15px 'Inter Tight', sans-serif",
  color: "#211a16",
  background: "#fbf8f2",
  border: "1.5px solid #211a16",
  borderRadius: 6,
  minHeight: 42,
  padding: "6px 12px",
  width: "100%",
};

export default function Sheet06PipelinePage() {
  const [params, setParams] = useState<PipelineSimulateRequest>(INITIAL_PIPELINE);
  const [pipeResp, setPipeResp] = useState<PipelineSimulateResponse | null>(null);
  const [pipeLoading, setPipeLoading] = useState(false);
  const [pipeError, setPipeError] = useState<string | null>(null);

  const [observed, setObserved] = useState(INITIAL_OBSERVED);
  const [calResp, setCalResp] = useState<TelemetryCalibrateResponse | null>(null);
  const [rawParsed, setRawParsed] = useState<TelemetryIngestResponse["parsed"] | null>(null);
  const [calLoading, setCalLoading] = useState(false);
  const [calError, setCalError] = useState<string | null>(null);

  const [telemetryMode, setTelemetryMode] = useState<"manual" | "raw">("manual");
  const [formatHint, setFormatHint] = useState<TelemetryFormatHint>("auto");
  const [rawPayload, setRawPayload] = useState<string>("");

  const executePipeline = useCallback(async (req: PipelineSimulateRequest) => {
    setPipeLoading(true);
    setPipeError(null);
    try {
      const data = await runPipeline(req);
      setPipeResp(data);
    } catch (err) {
      setPipeError(err instanceof Error ? err.message : "Failed to run end-to-end pipeline.");
    } finally {
      setPipeLoading(false);
    }
  }, []);

  // Auto-run on initial mount
  useEffect(() => {
    void executePipeline(INITIAL_PIPELINE);
  }, [executePipeline]);

  const handleLoadSampleTrace = () => {
    const predTtft = pipeResp?.result?.e2e_ttft_p99_ms ?? 130.0;
    const predTpot = pipeResp?.result?.e2e_tpot_p99_ms ?? 19.5;
    setObserved({
      observed_ttft_ms: Number((predTtft * 1.08).toFixed(2)),
      observed_tpot_ms: Number((predTpot * 1.09).toFixed(2)),
      observed_gpu_util_pct: 76.4,
      observed_rdma_gbps: Number((params.link_gbps * 0.78).toFixed(1)),
      source_kind: "vllm_trace",
      cluster_label: "h100-sxm-pod04-rocev2",
    });
  };

  const handleLoadSampleProm = () => {
    const predTtftSec = ((pipeResp?.result?.e2e_ttft_p99_ms ?? 130.0) * 1.07) / 1000;
    const predTpotSec = ((pipeResp?.result?.e2e_tpot_p99_ms ?? 19.5) * 1.08) / 1000;
    const rdmaGbps = Number((params.link_gbps * 0.79).toFixed(1));
    const sample = [
      "# HELP vllm:time_to_first_token_seconds Time to first token in seconds",
      "# TYPE vllm:time_to_first_token_seconds gauge",
      `vllm:time_to_first_token_seconds{model_name="llama-3.1-70b",quantile="0.99"} ${predTtftSec.toFixed(4)}`,
      "# HELP vllm:time_per_output_token_seconds Time per output token in seconds",
      "# TYPE vllm:time_per_output_token_seconds gauge",
      `vllm:time_per_output_token_seconds{model_name="llama-3.1-70b",quantile="0.99"} ${predTpotSec.toFixed(4)}`,
      "# HELP DCGM_FI_DEV_GPU_UTIL GPU utilization percentage",
      `DCGM_FI_DEV_GPU_UTIL{gpu="0",Hostname="h100-sxm-pod04"} 76.4`,
      "# HELP pts_rdma_gbps Observed RoCEv2 RDMA throughput in Gbps",
      `pts_rdma_gbps{nic="mlx5_0",fabric="rocev2"} ${rdmaGbps}`,
    ].join("\n");
    setRawPayload(sample);
    setFormatHint("prometheus_vllm");
    setObserved((prev) => ({
      ...prev,
      source_kind: "vllm_trace",
      cluster_label: "h100-sxm-pod04-rocev2",
    }));
  };

  const handleCalibrate = async () => {
    setCalLoading(true);
    setCalError(null);
    setRawParsed(null);
    try {
      const payload: TelemetryCalibrateRequest = {
        predicted_ttft_ms: pipeResp?.result?.e2e_ttft_p99_ms ?? 130.0,
        predicted_tpot_ms: pipeResp?.result?.e2e_tpot_p99_ms ?? 19.5,
        observed_ttft_ms: Number(observed.observed_ttft_ms) || 0.1,
        observed_tpot_ms: Number(observed.observed_tpot_ms) || 0.1,
        observed_gpu_util_pct: Number(observed.observed_gpu_util_pct) || 0,
        observed_rdma_gbps: Number(observed.observed_rdma_gbps) || 0,
        source_kind: observed.source_kind,
        cluster_label: observed.cluster_label.trim() || "unnamed-cluster",
      };
      const data = await calibrateTelemetry(payload);
      setCalResp(data);
    } catch (err) {
      setCalError(err instanceof Error ? err.message : "Telemetry calibration failed.");
    } finally {
      setCalLoading(false);
    }
  };

  const handleRawIngest = async () => {
    setCalLoading(true);
    setCalError(null);
    try {
      const payload: TelemetryIngestRequest = {
        raw_payload: rawPayload,
        format_hint: formatHint,
        predicted_ttft_ms: pipeResp?.result?.e2e_ttft_p99_ms ?? 130.0,
        predicted_tpot_ms: pipeResp?.result?.e2e_tpot_p99_ms ?? 19.5,
        source_kind: observed.source_kind,
        cluster_label: observed.cluster_label.trim() || "unnamed-cluster",
      };
      const data = await ingestRawTelemetry(payload);
      setCalResp(data);
      setRawParsed(data.parsed);
      setObserved((prev) => ({
        ...prev,
        observed_ttft_ms: data.parsed.observed_ttft_ms,
        observed_tpot_ms: data.parsed.observed_tpot_ms,
        observed_gpu_util_pct: data.parsed.observed_gpu_util_pct,
        observed_rdma_gbps: data.parsed.observed_rdma_gbps,
      }));
    } catch (err) {
      setCalError(err instanceof Error ? err.message : "Raw trace ingestion failed.");
    } finally {
      setCalLoading(false);
    }
  };

  const res = pipeResp?.result;
  const rcpt = pipeResp?.receipt;
  const wf = res?.waterfall_ms;

  const stages = [
    {
      key: "wire_and_queue_ms",
      label: "L1 Wire & AQM",
      ms: wf?.wire_and_queue_ms ?? 0,
      matchTokens: ["l1", "wire", "aqm", "queue", "fabric", "network"],
    },
    {
      key: "router_and_cascade_ms",
      label: "L2 Router & Cascade",
      ms: wf?.router_and_cascade_ms ?? 0,
      matchTokens: ["l2", "router", "cascade", "slm"],
    },
    {
      key: "prefill_compute_ms",
      label: "L3 Prefill Compute",
      ms: wf?.prefill_compute_ms ?? 0,
      matchTokens: ["l3", "prefill", "compute"],
    },
    {
      key: "rdma_kv_transfer_ms",
      label: "L4 RDMA KV Transfer",
      ms: wf?.rdma_kv_transfer_ms ?? 0,
      matchTokens: ["l4", "rdma", "kv", "transfer"],
    },
    {
      key: "decode_first_step_ms",
      label: "L5 Decode + EAGLE-3",
      ms: wf?.decode_first_step_ms ?? 0,
      matchTokens: ["l5", "decode", "eagle", "silicon", "hbm"],
    },
  ];

  const totalWaterfallMs = Math.max(
    0.01,
    stages.reduce((acc, s) => acc + s.ms, 0)
  );
  const dominantNorm = normalizeLayerKey(res?.dominant_bottleneck_layer ?? "");
  const maxStageMs = Math.max(...stages.map((s) => s.ms), 0.01);

  const isDominantStage = (stage: (typeof stages)[number]) => {
    if (dominantNorm) {
      if (stage.matchTokens.some((tok) => dominantNorm.includes(tok))) {
        return true;
      }
    }
    return stage.ms > 0 && stage.ms === maxStageMs;
  };

  const rcptId = String(rcpt?.receipt_id || "—");
  const rcptSha = String(rcpt?.sha256 || rcpt?.entry_hash || "—");

  return (
    <>
      {/* Dark-ink Espresso Hero */}
      <section className="dk band band-tight">
        <div className="wrap">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: 20,
            }}
          >
            <div style={{ maxWidth: 740, minWidth: 0 }}>
              <p className="eyebrow">Sheet 06 / 07 · Unified End-to-End Pipeline</p>
              <h1 style={{ marginTop: 8 }}>
                <Accent text="Couple *all three planes* into one latency waterfall, then calibrate." />
              </h1>
              <p className="lead">
                Adjust serving topology, SLM cascade share, quantization, and RoCEv2 fabric limits
                together. The engine computes a 5-stage prompt-to-silicon waterfall, stamps a
                SHA-256 decision receipt, and lets you measure residual drift against real cluster
                traces.
              </p>
            </div>
            <TitleBlock
              sheet="SHEET 06 / 07"
              title="End-to-End Pipeline"
              rev="REV 3.0"
              date="2026-12"
              status="COUPLED SIM"
              dark
            />
          </div>
        </div>
      </section>

      {/* Section A: Coupled 3-Plane Control Deck + 5-Stage SVG Latency Waterfall */}
      <section className="band">
        <div className="wrap">
          <div style={{ marginBottom: 20 }}>
            <p className="eyebrow">Section A · Coupled 3-Plane Simulation</p>
            <h2 style={{ marginTop: 4 }}>
              <Accent text="Five physical stages, *one* bounded decision receipt." />
            </h2>
          </div>

          <div className="split-bench">
            {/* Left Coupled Control Deck */}
            <div className="sheet">
              <p className="eyebrow">Coupled Control Deck</p>
              <h3 style={{ fontSize: 22, marginTop: 4, marginBottom: 12 }}>
                LLM + SLM + Fabric Levers
              </h3>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="pipe-mode">Serving Mode</label>
                  <span className="slider-val">{params.mode}</span>
                </div>
                <select
                  id="pipe-mode"
                  value={params.mode}
                  onChange={(e) =>
                    setParams({
                      ...params,
                      mode: e.target.value as PipelineSimulateRequest["mode"],
                    })
                  }
                >
                  <option value="disaggregated_xpyd">disaggregated_xpyd (Isolated P/D)</option>
                  <option value="colocated">colocated (Shared GPUs)</option>
                </select>
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="pipe-qps">Request Rate (QPS)</label>
                  <span className="slider-val num">{params.qps} req/s</span>
                </div>
                <input
                  id="pipe-qps"
                  type="range"
                  min={1}
                  max={80}
                  step={1}
                  value={params.qps}
                  onChange={(e) => setParams({ ...params, qps: Number(e.target.value) })}
                />
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="pipe-tokens">Prompt Tokens</label>
                  <span className="slider-val num">{params.prompt_tokens}</span>
                </div>
                <input
                  id="pipe-tokens"
                  type="range"
                  min={256}
                  max={16384}
                  step={256}
                  value={params.prompt_tokens}
                  onChange={(e) => setParams({ ...params, prompt_tokens: Number(e.target.value) })}
                />
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="pipe-kv-hit">Prefix KV Hit Rate</label>
                  <span className="slider-val num">{Math.round(params.kv_hit_rate * 100)}%</span>
                </div>
                <input
                  id="pipe-kv-hit"
                  type="range"
                  min={0}
                  max={0.95}
                  step={0.05}
                  value={params.kv_hit_rate}
                  onChange={(e) => setParams({ ...params, kv_hit_rate: Number(e.target.value) })}
                />
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="pipe-slm">SLM Cascade Share</label>
                  <span className="slider-val num">{params.slm_share_pct}%</span>
                </div>
                <input
                  id="pipe-slm"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={params.slm_share_pct}
                  onChange={(e) => setParams({ ...params, slm_share_pct: Number(e.target.value) })}
                />
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="pipe-quant">Quantization</label>
                  <span className="slider-val num">INT{params.quant_bits}</span>
                </div>
                <select
                  id="pipe-quant"
                  value={params.quant_bits}
                  onChange={(e) =>
                    setParams({
                      ...params,
                      quant_bits: Number(e.target.value) as 4 | 8 | 16,
                    })
                  }
                >
                  <option value={4}>4-bit (AWQ / FP4)</option>
                  <option value={8}>8-bit (FP8 / INT8)</option>
                  <option value={16}>16-bit (BF16 Baseline)</option>
                </select>
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="pipe-link">RoCEv2 Link Bandwidth</label>
                  <span className="slider-val num">{params.link_gbps} Gbps</span>
                </div>
                <input
                  id="pipe-link"
                  type="range"
                  min={100}
                  max={1600}
                  step={100}
                  value={params.link_gbps}
                  onChange={(e) => setParams({ ...params, link_gbps: Number(e.target.value) })}
                />
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="pipe-bdp">Switch Buffer Depth (BDP)</label>
                  <span className="slider-val num">{params.buffer_bdp.toFixed(1)}× BDP</span>
                </div>
                <input
                  id="pipe-bdp"
                  type="range"
                  min={0.5}
                  max={12}
                  step={0.5}
                  value={params.buffer_bdp}
                  onChange={(e) => setParams({ ...params, buffer_bdp: Number(e.target.value) })}
                />
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="pipe-kvgb">KV Transfer Payload</label>
                  <span className="slider-val num">{params.kv_gb.toFixed(1)} GB</span>
                </div>
                <input
                  id="pipe-kvgb"
                  type="range"
                  min={0.2}
                  max={16}
                  step={0.2}
                  value={params.kv_gb}
                  onChange={(e) => setParams({ ...params, kv_gb: Number(e.target.value) })}
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 10,
                  paddingTop: 10,
                }}
              >
                <div>
                  <label
                    htmlFor="pipe-slo-ttft"
                    className="mono"
                    style={{ fontSize: 12, color: "#5e5045", display: "block", marginBottom: 4 }}
                  >
                    SLO TTFT (ms)
                  </label>
                  <input
                    id="pipe-slo-ttft"
                    type="number"
                    min={10}
                    max={5000}
                    value={params.slo_ttft_ms}
                    onChange={(e) =>
                      setParams({ ...params, slo_ttft_ms: Math.max(10, Number(e.target.value)) })
                    }
                    style={INPUT_STYLE}
                  />
                </div>
                <div>
                  <label
                    htmlFor="pipe-slo-tpot"
                    className="mono"
                    style={{ fontSize: 12, color: "#5e5045", display: "block", marginBottom: 4 }}
                  >
                    SLO TPOT (ms)
                  </label>
                  <input
                    id="pipe-slo-tpot"
                    type="number"
                    min={1}
                    max={500}
                    value={params.slo_tpot_ms}
                    onChange={(e) =>
                      setParams({ ...params, slo_tpot_ms: Math.max(1, Number(e.target.value)) })
                    }
                    style={INPUT_STYLE}
                  />
                </div>
              </div>

              <button
                type="button"
                className="cta rust"
                disabled={pipeLoading}
                data-testid="run-pipeline-btn"
                onClick={() => void executePipeline(params)}
                style={{ width: "100%", marginTop: 18 }}
              >
                {pipeLoading ? "Running Coupled Pipeline…" : "Run End-to-End Pipeline"}
              </button>
            </div>

            {/* Right Results + 5-Stage Vector Waterfall + Receipt */}
            <div style={{ display: "flex", flexDirection: "column", gap: 20, minWidth: 0 }}>
              {pipeError && (
                <div className="notice" style={{ borderColor: "#a23026", color: "#a23026" }}>
                  <strong>Pipeline Error:</strong> {pipeError}
                </div>
              )}

              <div className="sheet">
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    marginBottom: 16,
                  }}
                >
                  <div>
                    <p className="eyebrow">End-to-End Verdict</p>
                    <h3 style={{ fontSize: 24, marginTop: 2 }}>5-Stage Latency Waterfall</h3>
                  </div>
                  <span
                    className={`badge ${res ? verdictTone(res.slo_verdict) : ""}`}
                    data-testid="pipeline-slo-verdict"
                  >
                    {res ? res.slo_verdict : "PENDING"}
                  </span>
                </div>

                {/* 3 KPI Tiles */}
                <div className="grid g3" style={{ marginBottom: 18 }}>
                  <div className="card" style={{ padding: 14 }}>
                    <span className="eyebrow">E2E TTFT p99</span>
                    <strong className="num" style={{ fontSize: 26, fontFamily: "Fraunces, serif" }}>
                      {res ? `${res.e2e_ttft_p99_ms.toFixed(1)} ms` : "—"}
                    </strong>
                    <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                      SLO target: &le; {params.slo_ttft_ms} ms
                    </span>
                  </div>
                  <div className="card" style={{ padding: 14 }}>
                    <span className="eyebrow">E2E TPOT p99</span>
                    <strong className="num" style={{ fontSize: 26, fontFamily: "Fraunces, serif" }}>
                      {res ? `${res.e2e_tpot_p99_ms.toFixed(2)} ms` : "—"}
                    </strong>
                    <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                      SLO target: &le; {params.slo_tpot_ms} ms/tok
                    </span>
                  </div>
                  <div className="card" style={{ padding: 14 }}>
                    <span className="eyebrow">Blended Cost / 1M</span>
                    <strong className="num" style={{ fontSize: 26, fontFamily: "Fraunces, serif" }}>
                      {res ? `$${res.e2e_blended_cost_per_m_usd.toFixed(3)}` : "—"}
                    </strong>
                    <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                      {params.slm_share_pct}% SLM · INT{params.quant_bits}
                    </span>
                  </div>
                </div>

                {/* Inline 5-Stage Vector Latency Waterfall SVG */}
                <svg
                  viewBox="0 0 640 246"
                  width="640"
                  height="246"
                  role="img"
                  aria-label="5-stage end-to-end prompt-to-silicon latency waterfall"
                  data-testid="pipeline-waterfall-svg"
                  style={{
                    width: "100%",
                    height: "auto",
                    background: "#f4ede1",
                    borderRadius: 6,
                    border: "1px solid #dccfba",
                  }}
                >
                  <text
                    x="16"
                    y="22"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fill="#5e5045"
                    letterSpacing="0.8"
                  >
                    STAGE (L1 → L5)
                  </text>
                  <text
                    x="184"
                    y="22"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fill="#5e5045"
                    letterSpacing="0.8"
                  >
                    CUMULATIVE WATERFALL BAR (MS)
                  </text>
                  <text
                    x="624"
                    y="22"
                    textAnchor="end"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fill="#5e5045"
                    letterSpacing="0.8"
                  >
                    DURATION
                  </text>
                  <line x1="16" y1="30" x2="624" y2="30" stroke="#dccfba" strokeWidth="1" />

                  {(() => {
                    const trackX = 184;
                    const trackW = 340;
                    let cumulativeMs = 0;

                    return stages.map((stage, idx) => {
                      const y = 44 + idx * 38;
                      const startRatio = cumulativeMs / totalWaterfallMs;
                      const widthRatio = stage.ms / totalWaterfallMs;
                      cumulativeMs += stage.ms;

                      const barX = trackX + startRatio * trackW;
                      const barW = Math.max(4, widthRatio * trackW);
                      const dominant = isDominantStage(stage);
                      const pct = Math.round(widthRatio * 100);

                      return (
                        <g key={stage.key}>
                          <text
                            x="16"
                            y={y + 15}
                            fontFamily="JetBrains Mono, monospace"
                            fontSize="11"
                            fontWeight={dominant ? "500" : "400"}
                            fill={dominant ? "#9b4019" : "#211a16"}
                          >
                            {stage.label}
                          </text>
                          <rect
                            x={trackX}
                            y={y}
                            width={trackW}
                            height="22"
                            rx="3"
                            fill="#ece4d5"
                            stroke="#dccfba"
                            strokeWidth="1"
                          />
                          <rect
                            x={barX}
                            y={y}
                            width={Math.min(barW, trackX + trackW - barX)}
                            height="22"
                            rx="3"
                            fill={dominant ? "#9b4019" : "#3a2e26"}
                          />
                          <text
                            x="624"
                            y={y + 15}
                            textAnchor="end"
                            fontFamily="JetBrains Mono, monospace"
                            fontSize="11"
                            fontWeight={dominant ? "500" : "400"}
                            fill={dominant ? "#9b4019" : "#211a16"}
                          >
                            {stage.ms.toFixed(1)} ms ({pct}%)
                          </text>
                        </g>
                      );
                    });
                  })()}

                  <line x1="16" y1="230" x2="624" y2="230" stroke="#dccfba" strokeWidth="1" />
                  <text
                    x="16"
                    y="241"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fill="#9b4019"
                  >
                    RUST BAR = DOMINANT BOTTLENECK LAYER
                  </text>
                  <text
                    x="624"
                    y="241"
                    textAnchor="end"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fill="#5e5045"
                  >
                    WATERFALL SUM: {totalWaterfallMs.toFixed(1)} ms
                  </text>
                </svg>

                {/* Bottleneck + Recommended Action */}
                {res && (
                  <div className="grid g2" style={{ marginTop: 18 }}>
                    <div className="card" style={{ padding: 14 }}>
                      <span className="eyebrow">Dominant Bottleneck Layer</span>
                      <span className="badge rust" style={{ alignSelf: "flex-start" }}>
                        {res.dominant_bottleneck_layer}
                      </span>
                      <p style={{ fontSize: 14, color: "#211a16" }}>
                        Highest single contributor in the coupled 5-stage waterfall under current
                        load and fabric settings.
                      </p>
                    </div>
                    <div className="card" style={{ padding: 14 }}>
                      <span className="eyebrow">Recommended Action</span>
                      <p style={{ fontSize: 14, color: "#211a16" }}>{res.recommended_action}</p>
                    </div>
                  </div>
                )}

                {res?.disproof_condition && (
                  <div className="notice falsifier" style={{ marginTop: 16 }}>
                    <p className="eyebrow" style={{ color: "#9b4019" }}>
                      Disproof Condition (What Would Prove This Wrong)
                    </p>
                    <p style={{ margin: "6px 0 0", fontSize: 14, color: "#211a16" }}>
                      {res.disproof_condition}
                    </p>
                  </div>
                )}
              </div>

              {/* Stamped Bounded Decision Receipt */}
              <div className="receipt-box" data-testid="pipeline-receipt">
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <strong>BOUNDED DECISION RECEIPT (PIPELINE)</strong>
                  <span>
                    hardware_validated: {String(res?.hardware_validated ?? false)} · claims_allowed:{" "}
                    {String(res?.claims_allowed ?? false)} · status:{" "}
                    {res?.review_status ?? "draft_awaiting_meaning_review"}
                  </span>
                </div>
                <div>
                  receipt_id: <strong data-testid="pipeline-receipt-id">{rcptId}</strong>
                </div>
                <div className="receipt-hash" data-testid="pipeline-receipt-sha256">
                  sha256: {rcptSha}
                </div>
                {pipeResp?.ledger_head && (
                  <div style={{ color: "#5e5045", wordBreak: "break-all" }}>
                    ledger_head:{" "}
                    {typeof pipeResp.ledger_head === "string"
                      ? `${pipeResp.ledger_head.slice(0, 24)}…`
                      : `#${pipeResp.ledger_head.index} · ${pipeResp.ledger_head.entry_hash.slice(0, 24)}…`}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section B: Predicted-vs-Observed Cluster Telemetry Calibration */}
      <section className="band band-sand">
        <div className="wrap">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "flex-end",
              gap: 16,
              marginBottom: 20,
            }}
          >
            <div>
              <p className="eyebrow">Section B · Live Telemetry Calibration</p>
              <h2 style={{ marginTop: 4 }}>
                <Accent text="Compare *Zero-GPU prediction* against ingested cluster traces." />
              </h2>
              <p className="lead">
                Keep analytical predictions strictly separate from observed hardware counters. Any
                TTFT or TPOT residual beyond 15% flags model drift and outputs a plain-language
                diagnosis.
              </p>
            </div>
            {telemetryMode === "manual" ? (
              <button
                type="button"
                className="cta ghost"
                data-testid="load-sample-trace-btn"
                onClick={handleLoadSampleTrace}
              >
                Load Sample vLLM/NIC Trace
              </button>
            ) : (
              <button
                type="button"
                className="cta ghost"
                data-testid="load-sample-prom-btn"
                onClick={handleLoadSampleProm}
              >
                Load Sample vLLM /metrics
              </button>
            )}
          </div>

          {/* Mode Toggle: Manual Metrics vs Raw Prometheus / JSON Trace */}
          <div className="seg" role="group" aria-label="Telemetry input mode" style={{ marginBottom: 20 }}>
            <button
              type="button"
              aria-pressed={telemetryMode === "manual"}
              data-testid="manual-metrics-tab"
              onClick={() => setTelemetryMode("manual")}
            >
              Manual Metrics
            </button>
            <button
              type="button"
              aria-pressed={telemetryMode === "raw"}
              data-testid="raw-trace-tab"
              onClick={() => setTelemetryMode("raw")}
            >
              Raw Prometheus / JSON Trace
            </button>
          </div>

          <div className="grid g2">
            {/* Left: Observed Trace Ingestion Form */}
            <div className="sheet">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <div>
                  <p className="eyebrow">Ingested Cluster Trace</p>
                  <h3 style={{ fontSize: 22, marginTop: 4 }}>
                    {telemetryMode === "manual"
                      ? "OBSERVED (Manual Counters)"
                      : "OBSERVED (Raw /metrics or JSON)"}
                  </h3>
                </div>
                <span className="badge">
                  {telemetryMode === "manual" ? "INPUT TRACE" : "RAW PARSER"}
                </span>
              </div>

              {telemetryMode === "manual" ? (
                <>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                      gap: 12,
                      marginTop: 16,
                    }}
                  >
                    <div>
                      <label
                        htmlFor="cal-source-kind"
                        className="mono"
                        style={{ fontSize: 12, color: "#5e5045", display: "block", marginBottom: 4 }}
                      >
                        Source Kind
                      </label>
                      <select
                        id="cal-source-kind"
                        value={observed.source_kind}
                        onChange={(e) =>
                          setObserved({
                            ...observed,
                            source_kind: e.target.value as TelemetrySourceKind,
                          })
                        }
                      >
                        <option value="vllm_trace">vllm_trace</option>
                        <option value="sglang_trace">sglang_trace</option>
                        <option value="dcgm_nic_trace">dcgm_nic_trace</option>
                        <option value="synthetic_replay">synthetic_replay</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="cal-cluster-label"
                        className="mono"
                        style={{ fontSize: 12, color: "#5e5045", display: "block", marginBottom: 4 }}
                      >
                        Cluster Label
                      </label>
                      <input
                        id="cal-cluster-label"
                        type="text"
                        value={observed.cluster_label}
                        onChange={(e) => setObserved({ ...observed, cluster_label: e.target.value })}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cal-obs-ttft"
                        className="mono"
                        style={{ fontSize: 12, color: "#5e5045", display: "block", marginBottom: 4 }}
                      >
                        Observed TTFT (ms)
                      </label>
                      <input
                        id="cal-obs-ttft"
                        type="number"
                        step="0.1"
                        min="0.1"
                        value={observed.observed_ttft_ms}
                        onChange={(e) =>
                          setObserved({ ...observed, observed_ttft_ms: Number(e.target.value) })
                        }
                        style={INPUT_STYLE}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cal-obs-tpot"
                        className="mono"
                        style={{ fontSize: 12, color: "#5e5045", display: "block", marginBottom: 4 }}
                      >
                        Observed TPOT (ms)
                      </label>
                      <input
                        id="cal-obs-tpot"
                        type="number"
                        step="0.1"
                        min="0.1"
                        value={observed.observed_tpot_ms}
                        onChange={(e) =>
                          setObserved({ ...observed, observed_tpot_ms: Number(e.target.value) })
                        }
                        style={INPUT_STYLE}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cal-obs-gpu"
                        className="mono"
                        style={{ fontSize: 12, color: "#5e5045", display: "block", marginBottom: 4 }}
                      >
                        Observed GPU Util (%)
                      </label>
                      <input
                        id="cal-obs-gpu"
                        type="number"
                        step="0.5"
                        min="0"
                        max="100"
                        value={observed.observed_gpu_util_pct}
                        onChange={(e) =>
                          setObserved({ ...observed, observed_gpu_util_pct: Number(e.target.value) })
                        }
                        style={INPUT_STYLE}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cal-obs-rdma"
                        className="mono"
                        style={{ fontSize: 12, color: "#5e5045", display: "block", marginBottom: 4 }}
                      >
                        Observed RDMA (Gbps)
                      </label>
                      <input
                        id="cal-obs-rdma"
                        type="number"
                        step="1"
                        min="0"
                        value={observed.observed_rdma_gbps}
                        onChange={(e) =>
                          setObserved({ ...observed, observed_rdma_gbps: Number(e.target.value) })
                        }
                        style={INPUT_STYLE}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    className="cta"
                    disabled={calLoading}
                    data-testid="run-calibration-btn"
                    onClick={() => void handleCalibrate()}
                    style={{ width: "100%", marginTop: 18 }}
                  >
                    {calLoading ? "Running Residual Calibration…" : "Run Residual Calibration"}
                  </button>
                </>
              ) : (
                <>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                      gap: 12,
                      marginTop: 16,
                    }}
                  >
                    <div>
                      <label
                        htmlFor="raw-format-hint"
                        className="mono"
                        style={{ fontSize: 12, color: "#5e5045", display: "block", marginBottom: 4 }}
                      >
                        Format Hint
                      </label>
                      <select
                        id="raw-format-hint"
                        value={formatHint}
                        onChange={(e) => setFormatHint(e.target.value as TelemetryFormatHint)}
                      >
                        <option value="auto">auto (Detect Format)</option>
                        <option value="prometheus_vllm">prometheus_vllm</option>
                        <option value="json_trace">json_trace</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="raw-source-kind"
                        className="mono"
                        style={{ fontSize: 12, color: "#5e5045", display: "block", marginBottom: 4 }}
                      >
                        Source Kind
                      </label>
                      <select
                        id="raw-source-kind"
                        value={observed.source_kind}
                        onChange={(e) =>
                          setObserved({
                            ...observed,
                            source_kind: e.target.value as TelemetrySourceKind,
                          })
                        }
                      >
                        <option value="vllm_trace">vllm_trace</option>
                        <option value="sglang_trace">sglang_trace</option>
                        <option value="dcgm_nic_trace">dcgm_nic_trace</option>
                        <option value="synthetic_replay">synthetic_replay</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="raw-cluster-label"
                        className="mono"
                        style={{ fontSize: 12, color: "#5e5045", display: "block", marginBottom: 4 }}
                      >
                        Cluster Label
                      </label>
                      <input
                        id="raw-cluster-label"
                        type="text"
                        value={observed.cluster_label}
                        onChange={(e) => setObserved({ ...observed, cluster_label: e.target.value })}
                      />
                    </div>
                  </div>

                  <div style={{ marginTop: 14 }}>
                    <label
                      htmlFor="raw-trace-payload"
                      className="mono"
                      style={{ fontSize: 12, color: "#5e5045", display: "block", marginBottom: 4 }}
                    >
                      Raw Prometheus /metrics or JSON Trace Payload
                    </label>
                    <textarea
                      id="raw-trace-payload"
                      data-testid="raw-trace-textarea"
                      rows={8}
                      value={rawPayload}
                      onChange={(e) => setRawPayload(e.target.value)}
                      placeholder="Paste Prometheus /metrics lines (vllm:time_to_first_token_seconds, DCGM_FI_DEV_GPU_UTIL, pts_rdma_gbps) or click 'Load Sample vLLM /metrics' above..."
                      style={{
                        font: "400 12px/1.5 'JetBrains Mono', monospace",
                        color: "#211a16",
                        background: "#f4ede1",
                        border: "1.5px solid #211a16",
                        borderRadius: 6,
                        padding: 12,
                        width: "100%",
                        resize: "vertical",
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    className="cta rust"
                    disabled={calLoading || !rawPayload.trim()}
                    data-testid="run-raw-ingest-btn"
                    onClick={() => void handleRawIngest()}
                    style={{ width: "100%", marginTop: 14 }}
                  >
                    {calLoading ? "Parsing & Calibrating…" : "Parse & Calibrate Raw Trace"}
                  </button>
                </>
              )}
            </div>

            {/* Right: Predicted vs Observed Residual Output */}
            <div className="sheet" data-testid="calibration-result">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <div>
                  <p className="eyebrow">Residual Analysis</p>
                  <h3 style={{ fontSize: 22, marginTop: 4 }}>Predicted vs. Observed</h3>
                </div>
                {calResp ? (
                  <span className={`badge ${calibrationTone(calResp.calibration_status)}`}>
                    {calResp.calibration_status}
                  </span>
                ) : (
                  <span className="ghosttag">AWAITING CALIBRATION</span>
                )}
              </div>

              {calError && (
                <div className="notice" style={{ marginTop: 14, borderColor: "#a23026", color: "#a23026" }}>
                  <strong>Calibration Error:</strong> {calError}
                </div>
              )}

              {rawParsed && (
                <div
                  className="notice"
                  data-testid="raw-parsed-summary"
                  style={{ marginTop: 14, background: "#f4ede1", padding: "10px 14px" }}
                >
                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                    <span className="eyebrow">Parsed Raw Trace</span>
                    <span className="badge rust">
                      {rawParsed.detected_format} · {rawParsed.parsed_metric_count} metrics
                    </span>
                  </div>
                  <p className="mono" style={{ margin: "6px 0 0", fontSize: 12, color: "#211a16" }}>
                    TTFT: <strong>{rawParsed.observed_ttft_ms.toFixed(2)} ms</strong> · TPOT:{" "}
                    <strong>{rawParsed.observed_tpot_ms.toFixed(2)} ms</strong> · GPU Util:{" "}
                    <strong>{rawParsed.observed_gpu_util_pct.toFixed(1)}%</strong> · RDMA:{" "}
                    <strong>{rawParsed.observed_rdma_gbps.toFixed(1)} Gbps</strong>
                  </p>
                </div>
              )}

              <div className="tbl-wrap" style={{ marginTop: 16 }}>
                <table>
                  <thead>
                    <tr>
                      <th>Metric</th>
                      <th>PREDICTED (Zero-GPU Sim)</th>
                      <th>OBSERVED (Ingested Trace)</th>
                      <th>Residual / Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <strong>TTFT p99</strong>
                      </td>
                      <td className="mono num">
                        {res ? `${res.e2e_ttft_p99_ms.toFixed(2)} ms` : "—"}
                      </td>
                      <td className="mono num">{Number(observed.observed_ttft_ms).toFixed(2)} ms</td>
                      <td className="mono num">
                        {calResp
                          ? `${calResp.ttft_residual_ms >= 0 ? "+" : ""}${calResp.ttft_residual_ms.toFixed(2)} ms (${calResp.ttft_error_pct.toFixed(1)}%)`
                          : "—"}
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <strong>TPOT p99</strong>
                      </td>
                      <td className="mono num">
                        {res ? `${res.e2e_tpot_p99_ms.toFixed(2)} ms` : "—"}
                      </td>
                      <td className="mono num">{Number(observed.observed_tpot_ms).toFixed(2)} ms</td>
                      <td className="mono num">
                        {calResp
                          ? `${calResp.tpot_residual_ms >= 0 ? "+" : ""}${calResp.tpot_residual_ms.toFixed(2)} ms (${calResp.tpot_error_pct.toFixed(1)}%)`
                          : "—"}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {calResp ? (
                <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 12 }}>
                  <div className="notice falsifier">
                    <p className="eyebrow" style={{ color: "#9b4019" }}>
                      Plain-Language Calibration Diagnosis
                    </p>
                    <p style={{ margin: "6px 0 0", fontSize: 14, color: "#211a16" }}>
                      {calResp.diagnosis}
                    </p>
                  </div>
                  <div className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                    calibration_id: <strong>{calResp.id}</strong> · source:{" "}
                    <strong>{calResp.source_kind}</strong> · cluster:{" "}
                    <strong>{calResp.cluster_label}</strong> · hardware_validated:{" "}
                    {String(calResp.hardware_validated)} · claims_allowed:{" "}
                    {String(calResp.claims_allowed)}
                  </div>
                </div>
              ) : (
                <p style={{ marginTop: 16, fontSize: 14, color: "#5e5045" }}>
                  Load a sample trace or paste raw Prometheus /metrics on the left, then run
                  calibration to compute signed residuals and detect model drift.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
