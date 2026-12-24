"use client";

import { useCallback, useEffect, useState } from "react";
import { Accent, TitleBlock } from "@/components/Chrome";
import {
  calibrateTelemetry,
  ingestRawTelemetry,
  runEmbodiedPipeline,
  runPipeline,
  type EmbodiedPipelineRequest,
  type EmbodiedPipelineResponse,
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

const INITIAL_EMBODIED: EmbodiedPipelineRequest = {
  workspace_id: "default",
  qps: 10,
  prompt_tokens: 1024,
  slm_share_pct: 80,
  link_gbps: 400,
  rtt_ms: 0.5,
  num_views: 256,
  kv_compression_mode: "hybrid_selective",
  render_compare_enabled: true,
  expert_mode: "plugin_pruned_at_inference",
  teacher_type: "dinov3",
  unlabeled_video_hours: 1000,
  corruption_severity: 0.0,
  target_hz: 10,
  gpu_tier: "thor_128gb",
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
  color: "var(--ink)",
  background: "var(--card)",
  border: "1.5px solid var(--ink)",
  borderRadius: 6,
  minHeight: 44,
  padding: "6px 12px",
  width: "100%",
};

export default function Sheet06PipelinePage() {
  const [pipelineMode, setPipelineMode] = useState<"classic" | "embodied">("classic");

  const [params, setParams] = useState<PipelineSimulateRequest>(INITIAL_PIPELINE);
  const [pipeResp, setPipeResp] = useState<PipelineSimulateResponse | null>(null);
  const [pipeLoading, setPipeLoading] = useState(false);
  const [pipeError, setPipeError] = useState<string | null>(null);

  const [embodiedParams, setEmbodiedParams] = useState<EmbodiedPipelineRequest>(INITIAL_EMBODIED);
  const [embodiedResp, setEmbodiedResp] = useState<EmbodiedPipelineResponse | null>(null);
  const [embodiedLoading, setEmbodiedLoading] = useState(false);
  const [embodiedError, setEmbodiedError] = useState<string | null>(null);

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

  const executeEmbodied = useCallback(async (req: EmbodiedPipelineRequest) => {
    setEmbodiedLoading(true);
    setEmbodiedError(null);
    try {
      const data = await runEmbodiedPipeline(req);
      setEmbodiedResp(data);
    } catch (err) {
      setEmbodiedError(
        err instanceof Error ? err.message : "Failed to run 5-plane embodied pipeline."
      );
    } finally {
      setEmbodiedLoading(false);
    }
  }, []);

  // Auto-run on initial mount
  useEffect(() => {
    void executePipeline(INITIAL_PIPELINE);
  }, [executePipeline]);

  const handleSelectEmbodiedMode = () => {
    setPipelineMode("embodied");
    if (!embodiedResp && !embodiedLoading) {
      void executeEmbodied(embodiedParams);
    }
  };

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
      label: "L1 Network Queue",
      ms: wf?.wire_and_queue_ms ?? 0,
      matchTokens: ["l1", "wire", "aqm", "queue", "fabric", "network"],
    },
    {
      key: "router_and_cascade_ms",
      label: "L2 Small-Model Route",
      ms: wf?.router_and_cascade_ms ?? 0,
      matchTokens: ["l2", "router", "cascade", "slm"],
    },
    {
      key: "prefill_compute_ms",
      label: "L3 Prompt Reading",
      ms: wf?.prefill_compute_ms ?? 0,
      matchTokens: ["l3", "prefill", "compute"],
    },
    {
      key: "rdma_kv_transfer_ms",
      label: "L4 Chip Memory Copy",
      ms: wf?.rdma_kv_transfer_ms ?? 0,
      matchTokens: ["l4", "rdma", "kv", "transfer"],
    },
    {
      key: "decode_first_step_ms",
      label: "L5 Word Generation",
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

  const embRes = embodiedResp?.result;
  const embRcpt = embodiedResp?.receipt;
  const embWf = embRes?.embodied_waterfall_ms;
  const embodiedStages = [
    {
      key: "wire_and_fabric_ms",
      label: "L1 Network Transfer",
      ms: embWf?.wire_and_fabric_ms ?? 0,
    },
    {
      key: "slm_router_ms",
      label: "L2 Command Router",
      ms: embWf?.slm_router_ms ?? 0,
    },
    {
      key: "streaming_3d_update_ms",
      label: "L3 3D Scene Update",
      ms: embWf?.streaming_3d_update_ms ?? 0,
    },
    {
      key: "wam_backbone_ms",
      label: "L4 Action Planner",
      ms: embWf?.wam_backbone_ms ?? 0,
    },
    {
      key: "wam_expert_tax_ms",
      label: "L5 Vision Extra Cost",
      ms: embWf?.wam_expert_tax_ms ?? 0,
    },
  ];
  const totalEmbodiedMs = Math.max(
    0.01,
    embodiedStages.reduce((acc, s) => acc + s.ms, 0)
  );
  const embRcptId = String(embRcpt?.receipt_id || "—");
  const embRcptSha = String(embRcpt?.sha256 || embRcpt?.entry_hash || "—");
  const embVramPct = embRes
    ? Math.min(100, Math.round((embRes.combined_peak_vram_gb / Math.max(1, embRes.gpu_vram_cap_gb)) * 100))
    : 0;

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
              <p className="eyebrow">Sheet 06 / 11 · Full End-to-End Latency Pipeline</p>
              <h1 style={{ marginTop: 8 }}>
                <Accent text="Combine *all five layers* into one wait-time breakdown, then check real logs." />
              </h1>
              <p className="lead">
                Delay in any single layer adds directly to the total wait before an answer or
                action finishes. Adjust chip splitting, small-model routing, network speed, 3D
                scene memory, and action planning together, then compare predictions against real
                server logs.
              </p>
            </div>
            <TitleBlock
              sheet="SHEET 06 / 11"
              title="Full Latency Pipeline"
              rev="REV 7.0"
              date="2026-12"
              status="5-LAYER SIM"
              dark
            />
          </div>
        </div>
      </section>

      {/* Section A: Coupled 3-Layer & 5-Layer Embodied Control Deck + SVG Latency Breakdown */}
      <section className="band">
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
              <p className="eyebrow">
                {pipelineMode === "classic"
                  ? "Section A · Coupled 3-Layer Serving Simulation"
                  : "Section A · 5-Layer Robot & Driving Control Simulation"}
              </p>
              <h2 style={{ marginTop: 4 }}>
                <Accent
                  text={
                    pipelineMode === "classic"
                      ? "Five physical stages, *one* SHA-256 stamped result."
                      : "Camera to 3D scene to action, *one* edge timing budget."
                  }
                />
              </h2>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <button
                type="button"
                className={pipelineMode === "classic" ? "cta rust" : "cta"}
                data-testid="classic-mode-tab"
                onClick={() => setPipelineMode("classic")}
                style={{ minHeight: 44, padding: "8px 14px", fontSize: 14 }}
              >
                3-Layer Text Serving Pipeline
              </button>
              <button
                type="button"
                className={pipelineMode === "embodied" ? "cta rust" : "cta"}
                data-testid="embodied-mode-tab"
                onClick={handleSelectEmbodiedMode}
                style={{ minHeight: 44, padding: "8px 14px", fontSize: 14 }}
              >
                5-Layer Robot &amp; Driving Pipeline
              </button>
            </div>
          </div>

          {pipelineMode === "classic" ? (
          <div className="split-bench">
            {/* Left Coupled Control Deck */}
            <div className="sheet">
              <p className="eyebrow">Pipeline Controls</p>
              <h3 style={{ fontSize: 22, marginTop: 4, marginBottom: 12 }}>
                Chip, Routing &amp; Network Settings
              </h3>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="pipe-mode">Chip Split Mode</label>
                  <span className="slider-val">
                    {params.mode === "disaggregated_xpyd" ? "Split chips" : "Shared chips"}
                  </span>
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
                  <option value="disaggregated_xpyd">
                    Split prompt reading &amp; word writing onto separate chips
                  </option>
                  <option value="colocated">Share the same chips for reading &amp; writing</option>
                </select>
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="pipe-qps">Requests per Second</label>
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
                  <label htmlFor="pipe-tokens">Prompt Length (tokens)</label>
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
                  <label htmlFor="pipe-kv-hit">Reused Prompt Memory</label>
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
                  <label htmlFor="pipe-slm">Handled by Small Fast Model</label>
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
                  <label htmlFor="pipe-quant">Model Weight Precision</label>
                  <span className="slider-val num">{params.quant_bits}-bit</span>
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
                  <option value={4}>4-bit (smallest memory footprint)</option>
                  <option value={8}>8-bit (balanced memory &amp; precision)</option>
                  <option value={16}>16-bit (full precision baseline)</option>
                </select>
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="pipe-link">Server Network Link Speed</label>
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
                  <label htmlFor="pipe-bdp">Switch Buffer Size (pipe multiples)</label>
                  <span className="slider-val num">{params.buffer_bdp.toFixed(1)}× pipe</span>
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
                  <label htmlFor="pipe-kvgb">Memory Copied Between Chips</label>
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
                    style={{ fontSize: 14, color: "var(--mute)", display: "block", marginBottom: 4 }}
                  >
                    Max Wait Before 1st Word (ms)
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
                    style={{ fontSize: 14, color: "var(--mute)", display: "block", marginBottom: 4 }}
                  >
                    Max Wait Between Words (ms)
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
                {pipeLoading ? "Running Full Pipeline…" : "Run Full Latency Pipeline"}
              </button>
            </div>

            {/* Right Results + 5-Stage Vector Waterfall + Receipt */}
            <div style={{ display: "flex", flexDirection: "column", gap: 20, minWidth: 0 }}>
              {pipeError && (
                <div className="notice" style={{ borderColor: "var(--err)", color: "var(--err)" }}>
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
                    <p className="eyebrow">End-to-End Result</p>
                    <h3 style={{ fontSize: 24, marginTop: 2 }}>5-Stage Wait-Time Breakdown</h3>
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
                    <span className="eyebrow">Wait Before First Word (p99)</span>
                    <strong className="num" style={{ fontSize: 26, fontFamily: "var(--font-display)" }}>
                      {res ? `${res.e2e_ttft_p99_ms.toFixed(1)} ms` : "—"}
                    </strong>
                    <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                      Target: &le; {params.slo_ttft_ms} ms
                    </span>
                  </div>
                  <div className="card" style={{ padding: 14 }}>
                    <span className="eyebrow">Wait Between Words (p99)</span>
                    <strong className="num" style={{ fontSize: 26, fontFamily: "var(--font-display)" }}>
                      {res ? `${res.e2e_tpot_p99_ms.toFixed(2)} ms` : "—"}
                    </strong>
                    <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                      Target: &le; {params.slo_tpot_ms} ms/word
                    </span>
                  </div>
                  <div className="card" style={{ padding: 14 }}>
                    <span className="eyebrow">Blended Cost / 1M Tokens</span>
                    <strong className="num" style={{ fontSize: 26, fontFamily: "var(--font-display)" }}>
                      {res ? `$${res.e2e_blended_cost_per_m_usd.toFixed(3)}` : "—"}
                    </strong>
                    <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                      {params.slm_share_pct}% small model · {params.quant_bits}-bit
                    </span>
                  </div>
                </div>

                {/* Inline 5-Stage Vector Latency Waterfall SVG */}
                <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "896px" }}><svg
                  viewBox="0 0 640 246"
                  width="640"
                  height="246"
                  role="img"
                  aria-label="5-stage end-to-end prompt-to-silicon latency waterfall"
                  data-testid="pipeline-waterfall-svg"
                  style={{
                    width: "100%",
                    height: "auto",
                    background: "var(--card)",
                    borderRadius: 6,
                    border: "1px solid var(--line)",
                  }}
                >
                  <text
                    x="16"
                    y="22"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fill="var(--mute)"
                    letterSpacing="0.8"
                  >
                    STAGE (L1 → L5)
                  </text>
                  <text
                    x="184"
                    y="22"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fill="var(--mute)"
                    letterSpacing="0.8"
                  >
                    CUMULATIVE WAIT TIME (MS)
                  </text>
                  <text
                    x="624"
                    y="22"
                    textAnchor="end"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fill="var(--mute)"
                    letterSpacing="0.8"
                  >
                    DURATION
                  </text>
                  <line x1="16" y1="30" x2="624" y2="30" stroke="var(--line)" strokeWidth="1" />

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
                            fill={dominant ? "var(--rust)" : "var(--ink)"}
                          >
                            {stage.label}
                          </text>
                          <rect
                            x={trackX}
                            y={y}
                            width={trackW}
                            height="22"
                            rx="3"
                            fill="var(--sand)"
                            stroke="var(--line)"
                            strokeWidth="1"
                          />
                          <rect
                            x={barX}
                            y={y}
                            width={Math.min(barW, trackX + trackW - barX)}
                            height="22"
                            rx="3"
                            fill={dominant ? "var(--rust)" : "var(--espresso)"}
                          />
                          <text
                            x="624"
                            y={y + 15}
                            textAnchor="end"
                            fontFamily="JetBrains Mono, monospace"
                            fontSize="11"
                            fontWeight={dominant ? "500" : "400"}
                            fill={dominant ? "var(--rust)" : "var(--ink)"}
                          >
                            {stage.ms.toFixed(1)} ms ({pct}%)
                          </text>
                        </g>
                      );
                    });
                  })()}

                  <line x1="16" y1="230" x2="624" y2="230" stroke="var(--line)" strokeWidth="1" />
                  <text
                    x="16"
                    y="241"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fill="var(--rust)"
                  >
                    RUST BAR = SLOWEST STAGE (MAIN BOTTLENECK)
                  </text>
                  <text
                    x="624"
                    y="241"
                    textAnchor="end"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fill="var(--mute)"
                  >
                    TOTAL WAIT: {totalWaterfallMs.toFixed(1)} ms
                  </text>
                </svg></div>

                {/* Bottleneck + Recommended Action */}
                {res && (
                  <div className="grid g2" style={{ marginTop: 18 }}>
                    <div className="card" style={{ padding: 14 }}>
                      <span className="eyebrow">Slowest Stage (Main Bottleneck)</span>
                      <span className="badge rust" style={{ alignSelf: "flex-start" }}>
                        {res.dominant_bottleneck_layer}
                      </span>
                      <p style={{ fontSize: 14, color: "var(--ink)" }}>
                        This single stage adds the most wait time under your current traffic and
                        network settings.
                      </p>
                    </div>
                    <div className="card" style={{ padding: 14 }}>
                      <span className="eyebrow">Recommended Action</span>
                      <p style={{ fontSize: 14, color: "var(--ink)" }}>{res.recommended_action}</p>
                    </div>
                  </div>
                )}

                {res?.disproof_condition && (
                  <div className="notice falsifier" style={{ marginTop: 16 }}>
                    <p className="eyebrow" style={{ color: "var(--rust)" }}>
                      What Would Prove This Wrong
                    </p>
                    <p style={{ margin: "6px 0 0", fontSize: 14, color: "var(--ink)" }}>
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
                  <strong>SHA-256 DECISION RECEIPT (PIPELINE)</strong>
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
                  <div style={{ color: "var(--mute)", wordBreak: "break-all" }}>
                    ledger_head:{" "}
                    {typeof pipeResp.ledger_head === "string"
                      ? `${pipeResp.ledger_head.slice(0, 24)}…`
                      : `#${pipeResp.ledger_head.index} · ${pipeResp.ledger_head.entry_hash.slice(0, 24)}…`}
                  </div>
                )}
              </div>
            </div>
          </div>
          ) : (
          <div className="split-bench">
            {/* Left Embodied 5-Layer Control Deck */}
            <div className="sheet">
              <p className="eyebrow">5-Layer Control Settings</p>
              <h3 style={{ fontSize: 22, marginTop: 4, marginBottom: 12 }}>
                Network, Routing, 3D Scene &amp; Planner
              </h3>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="emb-gpu-tier">Edge Chip Tier</label>
                  <span className="slider-val">{embodiedParams.gpu_tier}</span>
                </div>
                <select
                  id="emb-gpu-tier"
                  value={embodiedParams.gpu_tier}
                  onChange={(e) =>
                    setEmbodiedParams({
                      ...embodiedParams,
                      gpu_tier: e.target.value as EmbodiedPipelineRequest["gpu_tier"],
                    })
                  }
                >
                  <option value="thor_128gb">NVIDIA DRIVE Thor (128 GB)</option>
                  <option value="orin_agx_64gb">NVIDIA Jetson Orin AGX (64 GB)</option>
                  <option value="rtx_6000_ada">NVIDIA RTX 6000 Ada (48 GB)</option>
                  <option value="h100_80gb">NVIDIA H100 SXM (80 GB)</option>
                </select>
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="emb-target-hz">Required Control Rate (Hz)</label>
                  <span className="slider-val num">{embodiedParams.target_hz} Hz</span>
                </div>
                <input
                  id="emb-target-hz"
                  type="range"
                  min={5}
                  max={30}
                  step={1}
                  value={embodiedParams.target_hz}
                  onChange={(e) =>
                    setEmbodiedParams({ ...embodiedParams, target_hz: Number(e.target.value) })
                  }
                />
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="emb-views">Camera Views in 3D Scene</label>
                  <span className="slider-val num">{embodiedParams.num_views} views</span>
                </div>
                <input
                  id="emb-views"
                  type="range"
                  min={32}
                  max={600}
                  step={32}
                  value={embodiedParams.num_views}
                  onChange={(e) =>
                    setEmbodiedParams({ ...embodiedParams, num_views: Number(e.target.value) })
                  }
                />
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="emb-kv-mode">3D Scene Memory Compression</label>
                  <span className="slider-val">{embodiedParams.kv_compression_mode}</span>
                </div>
                <select
                  id="emb-kv-mode"
                  value={embodiedParams.kv_compression_mode}
                  onChange={(e) =>
                    setEmbodiedParams({
                      ...embodiedParams,
                      kv_compression_mode: e.target
                        .value as EmbodiedPipelineRequest["kv_compression_mode"],
                    })
                  }
                >
                  <option value="hybrid_selective">Selective pruning (&gt;90% memory cut)</option>
                  <option value="early_truncation">Early truncation (48% memory cut)</option>
                  <option value="full_kv">Full uncompressed memory baseline</option>
                </select>
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="emb-expert-mode">Vision Expert Mode</label>
                  <span className="slider-val">{embodiedParams.expert_mode}</span>
                </div>
                <select
                  id="emb-expert-mode"
                  value={embodiedParams.expert_mode}
                  onChange={(e) =>
                    setEmbodiedParams({
                      ...embodiedParams,
                      expert_mode: e.target.value as EmbodiedPipelineRequest["expert_mode"],
                    })
                  }
                >
                  <option value="plugin_pruned_at_inference">
                    Removed at runtime (0 ms extra wait)
                  </option>
                  <option value="always_on_visual_expert">
                    Always running (adds extra wait every step)
                  </option>
                  <option value="no_visual_expert">No vision expert (baseline planner)</option>
                </select>
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="emb-video-hrs">Unlabeled Driving Video</label>
                  <span className="slider-val num">{embodiedParams.unlabeled_video_hours} hrs</span>
                </div>
                <input
                  id="emb-video-hrs"
                  type="range"
                  min={0}
                  max={2000}
                  step={100}
                  value={embodiedParams.unlabeled_video_hours}
                  onChange={(e) =>
                    setEmbodiedParams({
                      ...embodiedParams,
                      unlabeled_video_hours: Number(e.target.value),
                    })
                  }
                />
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="emb-link-gbps">Network Link Speed</label>
                  <span className="slider-val num">{embodiedParams.link_gbps} Gbps</span>
                </div>
                <input
                  id="emb-link-gbps"
                  type="range"
                  min={100}
                  max={1600}
                  step={100}
                  value={embodiedParams.link_gbps}
                  onChange={(e) =>
                    setEmbodiedParams({ ...embodiedParams, link_gbps: Number(e.target.value) })
                  }
                />
              </div>

              <div style={{ paddingTop: 8 }}>
                <label
                  htmlFor="emb-workspace"
                  className="mono"
                  style={{ fontSize: 14, color: "var(--mute)", display: "block", marginBottom: 4 }}
                >
                  Workspace ID
                </label>
                <input
                  id="emb-workspace"
                  type="text"
                  value={embodiedParams.workspace_id}
                  onChange={(e) =>
                    setEmbodiedParams({
                      ...embodiedParams,
                      workspace_id: e.target.value || "default",
                    })
                  }
                  style={INPUT_STYLE}
                />
              </div>

              <button
                type="button"
                className="cta rust"
                disabled={embodiedLoading}
                data-testid="run-embodied-btn"
                onClick={() => void executeEmbodied(embodiedParams)}
                style={{ width: "100%", marginTop: 18 }}
              >
                {embodiedLoading
                  ? "Running 5-Layer Control Pipeline…"
                  : "Run 5-Layer Control Pipeline"}
              </button>
            </div>

            {/* Right Embodied Results + 5-Stage Waterfall SVG + VRAM Ceiling + Receipt */}
            <div style={{ display: "flex", flexDirection: "column", gap: 20, minWidth: 0 }}>
              {embodiedError && (
                <div className="notice" style={{ borderColor: "var(--err)", color: "var(--err)" }}>
                  <strong>Control Pipeline Error:</strong> {embodiedError}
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
                    <p className="eyebrow">5-Layer Control Result</p>
                    <h3 style={{ fontSize: 24, marginTop: 2 }}>
                      Control-Cycle Wait-Time Breakdown
                    </h3>
                  </div>
                  <span
                    className={`badge ${embRes ? verdictTone(embRes.embodied_verdict) : ""}`}
                    data-testid="embodied-verdict"
                  >
                    {embRes ? embRes.embodied_verdict : "PENDING"}
                  </span>
                </div>

                {/* 3 Embodied KPI Tiles */}
                <div className="grid g3" style={{ marginBottom: 18 }}>
                  <div className="card" style={{ padding: 14 }}>
                    <span className="eyebrow">Total Control Cycle</span>
                    <strong className="num" style={{ fontSize: 26, fontFamily: "var(--font-display)" }}>
                      {embRes ? `${embRes.e2e_control_cycle_ms.toFixed(1)} ms` : "—"}
                    </strong>
                    <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                      {embRes
                        ? `${embRes.achieved_control_hz.toFixed(1)} Hz / budget ≤ ${embRes.control_budget_ms} ms`
                        : "Target budget"}
                    </span>
                  </div>
                  <div className="card" style={{ padding: 14 }}>
                    <span className="eyebrow">Peak Chip Memory</span>
                    <strong className="num" style={{ fontSize: 26, fontFamily: "var(--font-display)" }}>
                      {embRes ? `${embRes.combined_peak_vram_gb.toFixed(1)} GB` : "—"}
                    </strong>
                    <span
                      className="mono"
                      style={{
                        fontSize: 14,
                        color: embRes && !embRes.fits_edge_vram ? "var(--err)" : "var(--mute)",
                      }}
                    >
                      {embRes
                        ? `Cap ${embRes.gpu_vram_cap_gb} GB (${embVramPct}%) · ${
                            embRes.fits_edge_vram ? "FITS" : "OVER LIMIT"
                          }`
                        : "Chip memory cap"}
                    </span>
                  </div>
                  <div className="card" style={{ padding: 14 }}>
                    <span className="eyebrow">Planning &amp; 3D Quality</span>
                    <strong className="num" style={{ fontSize: 26, fontFamily: "var(--font-display)" }}>
                      {embRes ? `${embRes.estimated_navhard_epdms.toFixed(1)} score` : "—"}
                    </strong>
                    <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                      {embRes
                        ? `${embRes.estimated_psnr_db.toFixed(2)} dB image · ${embRes.kv_reduction_pct.toFixed(1)}% memory cut`
                        : "Driving + 3D quality"}
                    </span>
                  </div>
                </div>

                {/* Inline 5-Stage Embodied Control-Cycle Waterfall SVG */}
                <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "896px" }}><svg
                  viewBox="0 0 640 246"
                  width="640"
                  height="246"
                  role="img"
                  aria-label="5-stage robot and driving control-cycle wait-time breakdown"
                  data-testid="embodied-waterfall-svg"
                  style={{
                    width: "100%",
                    height: "auto",
                    background: "var(--card)",
                    borderRadius: 6,
                    border: "1px solid var(--line)",
                  }}
                >
                  <text
                    x="16"
                    y="22"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fill="var(--mute)"
                    letterSpacing="0.8"
                  >
                    CONTROL STAGE (L1 → L5)
                  </text>
                  <text
                    x="184"
                    y="22"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fill="var(--mute)"
                    letterSpacing="0.8"
                  >
                    CONTROL-CYCLE WAIT TIME (MS)
                  </text>
                  <text
                    x="624"
                    y="22"
                    textAnchor="end"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fill="var(--mute)"
                    letterSpacing="0.8"
                  >
                    DURATION
                  </text>
                  <line x1="16" y1="30" x2="624" y2="30" stroke="var(--line)" strokeWidth="1" />

                  {(() => {
                    const trackX = 184;
                    const trackW = 340;
                    let cumulativeMs = 0;

                    return embodiedStages.map((stage, idx) => {
                      const y = 44 + idx * 38;
                      const startRatio = cumulativeMs / totalEmbodiedMs;
                      const widthRatio = stage.ms / totalEmbodiedMs;
                      cumulativeMs += stage.ms;

                      const barX = trackX + startRatio * trackW;
                      const barW = stage.ms > 0 ? Math.max(4, widthRatio * trackW) : 2;
                      const dominant = embRes?.dominant_bottleneck_stage === stage.key;
                      const pct = Math.round(widthRatio * 100);

                      return (
                        <g key={stage.key}>
                          <text
                            x="16"
                            y={y + 15}
                            fontFamily="JetBrains Mono, monospace"
                            fontSize="11"
                            fontWeight={dominant ? "500" : "400"}
                            fill={dominant ? "var(--rust)" : "var(--ink)"}
                          >
                            {stage.label}
                          </text>
                          <rect
                            x={trackX}
                            y={y}
                            width={trackW}
                            height="22"
                            rx="3"
                            fill="var(--sand)"
                            stroke="var(--line)"
                            strokeWidth="1"
                          />
                          <rect
                            x={barX}
                            y={y}
                            width={Math.min(barW, trackX + trackW - barX)}
                            height="22"
                            rx="3"
                            fill={dominant ? "var(--rust)" : "var(--espresso)"}
                          />
                          <text
                            x="624"
                            y={y + 15}
                            textAnchor="end"
                            fontFamily="JetBrains Mono, monospace"
                            fontSize="11"
                            fontWeight={dominant ? "500" : "400"}
                            fill={dominant ? "var(--rust)" : "var(--ink)"}
                          >
                            {stage.ms.toFixed(1)} ms ({pct}%)
                          </text>
                        </g>
                      );
                    });
                  })()}

                  <line x1="16" y1="230" x2="624" y2="230" stroke="var(--line)" strokeWidth="1" />
                  <text
                    x="16"
                    y="241"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fill="var(--rust)"
                  >
                    RUST BAR = SLOWEST STAGE · BUDGET {embRes?.control_budget_ms ?? 100} MS
                  </text>
                  <text
                    x="624"
                    y="241"
                    textAnchor="end"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fill="var(--mute)"
                  >
                    CYCLE TOTAL: {totalEmbodiedMs.toFixed(1)} ms
                  </text>
                </svg></div>

                {embRes && (
                  <div className="grid g2" style={{ marginTop: 18 }}>
                    <div className="card" style={{ padding: 14 }}>
                      <span className="eyebrow">Slowest Stage (Main Bottleneck)</span>
                      <span className="badge rust" style={{ alignSelf: "flex-start" }}>
                        {embRes.dominant_bottleneck_layer}
                      </span>
                      <p style={{ fontSize: 14, color: "var(--ink)" }}>
                        Workspace: <code>{embRes.workspace_id}</code> · Chip:{" "}
                        <code>{embRes.gpu_tier}</code>
                      </p>
                    </div>
                    <div className="card" style={{ padding: 14 }}>
                      <span className="eyebrow">Recommended Action</span>
                      <p style={{ fontSize: 14, color: "var(--ink)" }}>{embRes.recommended_action}</p>
                    </div>
                  </div>
                )}

                {embRes?.disproof_condition && (
                  <div className="notice falsifier" style={{ marginTop: 16 }}>
                    <p className="eyebrow" style={{ color: "var(--rust)" }}>
                      What Would Prove This Wrong
                    </p>
                    <p style={{ margin: "6px 0 0", fontSize: 14, color: "var(--ink)" }}>
                      {embRes.disproof_condition}
                    </p>
                  </div>
                )}
              </div>

              {/* Stamped Embodied Bounded Decision Receipt */}
              <div className="receipt-box" data-testid="embodied-receipt">
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <strong>SHA-256 DECISION RECEIPT (5-LAYER CONTROL)</strong>
                  <span>
                    hardware_validated: {String(embRes?.hardware_validated ?? false)} ·
                    claims_allowed: {String(embRes?.claims_allowed ?? false)} · status:{" "}
                    {embRes?.review_status ?? "draft_awaiting_meaning_review"}
                  </span>
                </div>
                <div>
                  receipt_id: <strong data-testid="embodied-receipt-id">{embRcptId}</strong>
                </div>
                <div className="receipt-hash" data-testid="embodied-receipt-sha256">
                  sha256: {embRcptSha}
                </div>
                {embodiedResp?.ledger_head && (
                  <div style={{ color: "var(--mute)", wordBreak: "break-all" }}>
                    ledger_head:{" "}
                    {typeof embodiedResp.ledger_head === "string"
                      ? `${embodiedResp.ledger_head.slice(0, 24)}…`
                      : `#${embodiedResp.ledger_head.index} · ${embodiedResp.ledger_head.entry_hash.slice(0, 24)}…`}
                  </div>
                )}
              </div>
            </div>
          </div>
          )}
        </div>
      </section>

      {/* Section B: Predicted-vs-Observed Cluster Log Calibration */}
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
              <p className="eyebrow">Section B · Check Against Real Server Logs</p>
              <h2 style={{ marginTop: 4 }}>
                <Accent text="Compare *CPU predictions* against real cluster logs." />
              </h2>
              <p className="lead">
                Keep equation estimates strictly separate from real hardware readings. If actual
                wait before the first word or between output words differs by more than 15%, this
                flags model drift in plain language.
              </p>
            </div>
            {telemetryMode === "manual" ? (
              <button
                type="button"
                className="cta ghost"
                data-testid="load-sample-trace-btn"
                onClick={handleLoadSampleTrace}
              >
                Load Sample Server Log
              </button>
            ) : (
              <button
                type="button"
                className="cta ghost"
                data-testid="load-sample-prom-btn"
                onClick={handleLoadSampleProm}
              >
                Load Sample /metrics Log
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
              Manual Numbers
            </button>
            <button
              type="button"
              aria-pressed={telemetryMode === "raw"}
              data-testid="raw-trace-tab"
              onClick={() => setTelemetryMode("raw")}
            >
              Raw Prometheus / JSON Log
            </button>
          </div>

          <div className="grid g2">
            {/* Left: Observed Trace Ingestion Form */}
            <div className="sheet">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <div>
                  <p className="eyebrow">Observed Server Log</p>
                  <h3 style={{ fontSize: 22, marginTop: 4 }}>
                    {telemetryMode === "manual"
                      ? "Observed (Manual Numbers)"
                      : "Observed (Raw /metrics or JSON)"}
                  </h3>
                </div>
                <span className="badge">
                  {telemetryMode === "manual" ? "MANUAL INPUT" : "RAW PARSER"}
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
                        style={{ fontSize: 14, color: "var(--mute)", display: "block", marginBottom: 4 }}
                      >
                        Log Source Type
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
                        style={{ fontSize: 14, color: "var(--mute)", display: "block", marginBottom: 4 }}
                      >
                        Cluster Name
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
                        style={{ fontSize: 14, color: "var(--mute)", display: "block", marginBottom: 4 }}
                      >
                        Observed Wait Before 1st Word (ms)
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
                        style={{ fontSize: 14, color: "var(--mute)", display: "block", marginBottom: 4 }}
                      >
                        Observed Wait Between Words (ms)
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
                        style={{ fontSize: 14, color: "var(--mute)", display: "block", marginBottom: 4 }}
                      >
                        Observed Chip Load (%)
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
                        style={{ fontSize: 14, color: "var(--mute)", display: "block", marginBottom: 4 }}
                      >
                        Observed Chip-to-Chip Network (Gbps)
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
                    {calLoading ? "Checking Prediction Error…" : "Compare Predicted vs. Observed"}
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
                        style={{ fontSize: 14, color: "var(--mute)", display: "block", marginBottom: 4 }}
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
                        style={{ fontSize: 14, color: "var(--mute)", display: "block", marginBottom: 4 }}
                      >
                        Log Source Type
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
                        style={{ fontSize: 14, color: "var(--mute)", display: "block", marginBottom: 4 }}
                      >
                        Cluster Name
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
                      style={{ fontSize: 14, color: "var(--mute)", display: "block", marginBottom: 4 }}
                    >
                      Raw Prometheus /metrics or JSON Log
                    </label>
                    <textarea
                      id="raw-trace-payload"
                      data-testid="raw-trace-textarea"
                      rows={8}
                      value={rawPayload}
                      onChange={(e) => setRawPayload(e.target.value)}
                      placeholder="Paste Prometheus /metrics lines or click 'Load Sample /metrics Log' above..."
                      style={{
                        font: "400 12px/1.5 'JetBrains Mono', monospace",
                        color: "var(--ink)",
                        background: "var(--card)",
                        border: "1.5px solid var(--ink)",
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
                    {calLoading ? "Parsing & Comparing…" : "Parse Log & Check Prediction Error"}
                  </button>
                </>
              )}
            </div>

            {/* Right: Predicted vs Observed Residual Output */}
            <div className="sheet" data-testid="calibration-result">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <div>
                  <p className="eyebrow">Prediction Error Check</p>
                  <h3 style={{ fontSize: 22, marginTop: 4 }}>Predicted vs. Observed</h3>
                </div>
                {calResp ? (
                  <span className={`badge ${calibrationTone(calResp.calibration_status)}`}>
                    {calResp.calibration_status}
                  </span>
                ) : (
                  <span className="ghosttag">NOT CHECKED YET</span>
                )}
              </div>

              {calError && (
                <div className="notice" style={{ marginTop: 14, borderColor: "var(--err)", color: "var(--err)" }}>
                  <strong>Calibration Error:</strong> {calError}
                </div>
              )}

              {rawParsed && (
                <div
                  className="notice"
                  data-testid="raw-parsed-summary"
                  style={{ marginTop: 14, background: "var(--card)", padding: "10px 14px" }}
                >
                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                    <span className="eyebrow">Parsed Raw Log</span>
                    <span className="badge rust">
                      {rawParsed.detected_format} · {rawParsed.parsed_metric_count} metrics
                    </span>
                  </div>
                  <p className="mono" style={{ margin: "6px 0 0", fontSize: 14, color: "var(--ink)" }}>
                    First-word wait: <strong>{rawParsed.observed_ttft_ms.toFixed(2)} ms</strong> · Between-word wait:{" "}
                    <strong>{rawParsed.observed_tpot_ms.toFixed(2)} ms</strong> · Chip load:{" "}
                    <strong>{rawParsed.observed_gpu_util_pct.toFixed(1)}%</strong> · Network:{" "}
                    <strong>{rawParsed.observed_rdma_gbps.toFixed(1)} Gbps</strong>
                  </p>
                </div>
              )}

              <div className="tbl-wrap" style={{ marginTop: 16 }}>
                <table>
                  <thead>
                    <tr>
                      <th>Metric</th>
                      <th>Predicted (CPU Equations)</th>
                      <th>Observed (Real Log)</th>
                      <th>Difference / Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <strong>Wait Before First Word (p99)</strong>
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
                        <strong>Wait Between Output Words (p99)</strong>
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
                    <p className="eyebrow" style={{ color: "var(--rust)" }}>
                      Plain-Language Calibration Diagnosis
                    </p>
                    <p style={{ margin: "6px 0 0", fontSize: 14, color: "var(--ink)" }}>
                      {calResp.diagnosis}
                    </p>
                  </div>
                  <div className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                    calibration_id: <strong>{calResp.id}</strong> · source:{" "}
                    <strong>{calResp.source_kind}</strong> · cluster:{" "}
                    <strong>{calResp.cluster_label}</strong> · hardware_validated:{" "}
                    {String(calResp.hardware_validated)} · claims_allowed:{" "}
                    {String(calResp.claims_allowed)}
                  </div>
                </div>
              ) : (
                <p style={{ marginTop: 16, fontSize: 14, color: "var(--mute)" }}>
                  Load a sample log or paste raw Prometheus /metrics on the left, then compare
                  predictions against real numbers to check for model drift.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
