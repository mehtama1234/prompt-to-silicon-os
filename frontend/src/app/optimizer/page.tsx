"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Accent, TitleBlock } from "@/components/Chrome";
import {
  compareArchitectures,
  runParetoSweep,
  type CompareArchitecturesResponse,
  type ParetoCandidate,
  type ParetoSweepRequest,
  type ParetoSweepResponse,
  type PipelineSimulateRequest,
} from "@/lib/api";

const INITIAL_PARETO_REQ: ParetoSweepRequest = {
  qps: 24,
  prompt_tokens: 4096,
  kv_hit_rate: 0.35,
  slo_ttft_ms: 250,
  slo_tpot_ms: 35,
};

const BASELINE_A_DEFAULT: PipelineSimulateRequest = {
  qps: 24,
  prompt_tokens: 4096,
  kv_hit_rate: 0.35,
  mode: "colocated",
  slm_share_pct: 0,
  quant_bits: 16,
  eagle_alpha: 0.65,
  link_gbps: 100,
  buffer_bdp: 4,
  rtt_ms: 0.4,
  kv_gb: 2.4,
  rpki_enabled: true,
  slo_ttft_ms: 250,
  slo_tpot_ms: 35,
};

const CANDIDATE_B_DEFAULT: PipelineSimulateRequest = {
  qps: 24,
  prompt_tokens: 4096,
  kv_hit_rate: 0.35,
  mode: "disaggregated_xpyd",
  slm_share_pct: 70,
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

function verdictTone(verdict: string): "ok" | "warn" | "err" {
  const v = verdict.toUpperCase();
  if (
    v.includes("PASS") ||
    v.includes("CANDIDATE") ||
    v.includes("DOMINATES") ||
    v.includes("IMPROVE") ||
    v.includes("WIN")
  ) {
    return "ok";
  }
  if (v.includes("TRADE") || v.includes("MIXED") || v.includes("MARGINAL") || v.includes("WARN")) {
    return "warn";
  }
  return "err";
}

function formatSigned(val: number, decimals = 1, suffix = ""): string {
  const sign = val > 0 ? "+" : "";
  return `${sign}${val.toFixed(decimals)}${suffix}`;
}

function formatAnnualUsd(val: number): string {
  const abs = Math.abs(val);
  const sign = val > 0 ? "+" : val < 0 ? "-" : "";
  if (abs >= 1_000_000) {
    return `${sign}$${(abs / 1_000_000).toFixed(2)}M/yr`;
  }
  if (abs >= 1_000) {
    return `${sign}$${(abs / 1_000).toFixed(1)}k/yr`;
  }
  return `${sign}$${abs.toFixed(0)}/yr`;
}

export default function Sheet07OptimizerPage() {
  // Section A: Pareto Frontier State
  const [paretoReq, setParetoReq] = useState<ParetoSweepRequest>(INITIAL_PARETO_REQ);
  const [paretoResp, setParetoResp] = useState<ParetoSweepResponse | null>(null);
  const [paretoLoading, setParetoLoading] = useState(false);
  const [paretoError, setParetoError] = useState<string | null>(null);
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);

  // Section B: Counterfactual A vs B State
  const [baselineA, setBaselineA] = useState<PipelineSimulateRequest>(BASELINE_A_DEFAULT);
  const [candidateB, setCandidateB] = useState<PipelineSimulateRequest>(CANDIDATE_B_DEFAULT);
  const [compareResp, setCompareResp] = useState<CompareArchitecturesResponse | null>(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareError, setCompareError] = useState<string | null>(null);

  const executePareto = useCallback(async (req: ParetoSweepRequest) => {
    setParetoLoading(true);
    setParetoError(null);
    try {
      const data = await runParetoSweep(req);
      setParetoResp(data);
      const rec = data.frontier?.recommended_candidate;
      if (rec) {
        setSelectedLabel(rec.label);
      } else if (data.frontier?.candidates?.length) {
        setSelectedLabel(data.frontier.candidates[0].label);
      }
    } catch (err) {
      setParetoError(err instanceof Error ? err.message : "Failed to run 24-setup cost-vs-speed sweep.");
    } finally {
      setParetoLoading(false);
    }
  }, []);

  const executeCompare = useCallback(
    async (base: PipelineSimulateRequest, cand: PipelineSimulateRequest) => {
      setCompareLoading(true);
      setCompareError(null);
      try {
        const data = await compareArchitectures({ baseline: base, candidate: cand });
        setCompareResp(data);
      } catch (err) {
        setCompareError(
          err instanceof Error ? err.message : "Failed to run side-by-side A/B comparison."
        );
      } finally {
        setCompareLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void executePareto(INITIAL_PARETO_REQ);
    void executeCompare(BASELINE_A_DEFAULT, CANDIDATE_B_DEFAULT);
  }, [executePareto, executeCompare]);

  const frontier = paretoResp?.frontier;
  const candidates = frontier?.candidates ?? [];
  const recommended = frontier?.recommended_candidate ?? null;

  const selectedCandidate: ParetoCandidate | null = useMemo(() => {
    if (!candidates.length) return null;
    if (selectedLabel) {
      const found = candidates.find((c) => c.label === selectedLabel);
      if (found) return found;
    }
    return recommended ?? candidates[0];
  }, [candidates, selectedLabel, recommended]);

  // SVG Scatter Plot geometry
  const plot = useMemo(() => {
    const W = 640;
    const H = 340;
    const padL = 68;
    const padR = 26;
    const padT = 26;
    const padB = 50;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const costs = candidates.map((c) => c.e2e_blended_cost_per_m_usd);
    const ttfts = candidates.map((c) => c.e2e_ttft_p99_ms);
    const sloLine = frontier?.slo_ttft_ms ?? paretoReq.slo_ttft_ms;

    const rawMinX = costs.length ? Math.min(...costs) : 0;
    const rawMaxX = costs.length ? Math.max(...costs) : 1;
    const spanX = Math.max(0.05, rawMaxX - rawMinX);
    const minX = Math.max(0, rawMinX - spanX * 0.1);
    const maxX = rawMaxX + spanX * 0.12;

    const rawMaxY = Math.max(sloLine * 1.15, ...(ttfts.length ? ttfts : [300]));
    const minY = 0;
    const maxY = Math.max(50, rawMaxY * 1.08);

    const xOf = (cost: number) => padL + ((cost - minX) / Math.max(0.001, maxX - minX)) * plotW;
    const yOf = (ttft: number) => padT + plotH - ((ttft - minY) / Math.max(1, maxY - minY)) * plotH;

    const paretoPoints = candidates
      .filter((c) => c.is_pareto_optimal)
      .slice()
      .sort((a, b) => a.e2e_blended_cost_per_m_usd - b.e2e_blended_cost_per_m_usd);

    const polylinePts = paretoPoints
      .map((c) => `${xOf(c.e2e_blended_cost_per_m_usd).toFixed(1)},${yOf(c.e2e_ttft_p99_ms).toFixed(1)}`)
      .join(" ");

    const xTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => minX + t * (maxX - minX));
    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => minY + t * (maxY - minY));

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      sloLine,
      xOf,
      yOf,
      paretoPoints,
      polylinePts,
      xTicks,
      yTicks,
    };
  }, [candidates, frontier, paretoReq.slo_ttft_ms]);

  const cmp = compareResp?.comparison;
  const cmpRcpt = compareResp?.receipt;
  const cmpRcptId = String(cmpRcpt?.receipt_id || "—");
  const cmpRcptSha = String(cmpRcpt?.sha256 || cmpRcpt?.entry_hash || "—");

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
              <p className="eyebrow">Sheet 07 / 07 · Side-by-Side A/B Comparison &amp; Best Cost-vs-Speed Trade-Off Curve</p>
              <h1 style={{ marginTop: 8 }}>
                <Accent text="Sweep *24 server setups*, find the best cost-vs-speed curve, then compare A vs B." />
              </h1>
              <p className="lead">
                Instead of tuning one slider at a time, sweep server layout, small-model routing
                share, weight compression, and server network link speed across 24 candidate setups.
                Inspect the best cost-vs-speed trade-off curve, compare Baseline A against Candidate
                B side-by-side, and stamp a SHA-256 decision receipt.
              </p>
            </div>
            <TitleBlock
              sheet="SHEET 07 / 07"
              title="Cost-vs-Wait Optimizer"
              rev="REV 3.0"
              date="2026-12"
              status="ZERO-GPU SIM"
              dark
            />
          </div>
        </div>
      </section>

      {/* Section A: Live 24-Candidate Cost-vs-Speed Trade-Off Curve SVG Scatter Plot */}
      <section className="band">
        <div className="wrap">
          <div style={{ marginBottom: 20 }}>
            <p className="eyebrow">Section A · 24-Setup Best Cost-vs-Speed Trade-Off Curve</p>
            <h2 style={{ marginTop: 4 }}>
              <Accent text="Cheapest setup that meets the wait limit on the *cost-vs-speed curve*." />
            </h2>
          </div>

          <div className="split-bench">
            {/* Left Workload Envelope Controls */}
            <div className="sheet">
              <p className="eyebrow">Traffic &amp; Speed Goals</p>
              <h3 style={{ fontSize: 22, marginTop: 4, marginBottom: 12 }}>
                Traffic &amp; Target Wait Limits
              </h3>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="opt-qps">Requests Per Second</label>
                  <span className="slider-val num">{paretoReq.qps} req/s</span>
                </div>
                <input
                  id="opt-qps"
                  type="range"
                  min={1}
                  max={80}
                  step={1}
                  value={paretoReq.qps}
                  onChange={(e) => setParetoReq({ ...paretoReq, qps: Number(e.target.value) })}
                />
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="opt-tokens">Prompt Length (words / tokens)</label>
                  <span className="slider-val num">{paretoReq.prompt_tokens}</span>
                </div>
                <input
                  id="opt-tokens"
                  type="range"
                  min={256}
                  max={16384}
                  step={256}
                  value={paretoReq.prompt_tokens}
                  onChange={(e) =>
                    setParetoReq({ ...paretoReq, prompt_tokens: Number(e.target.value) })
                  }
                />
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="opt-kv">Saved Prompt Prefix Reuse Rate</label>
                  <span className="slider-val num">{Math.round(paretoReq.kv_hit_rate * 100)}%</span>
                </div>
                <input
                  id="opt-kv"
                  type="range"
                  min={0}
                  max={0.95}
                  step={0.05}
                  value={paretoReq.kv_hit_rate}
                  onChange={(e) =>
                    setParetoReq({ ...paretoReq, kv_hit_rate: Number(e.target.value) })
                  }
                />
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="opt-slo-ttft">Target Wait Limit — Before First Word</label>
                  <span className="slider-val num">{paretoReq.slo_ttft_ms} ms</span>
                </div>
                <input
                  id="opt-slo-ttft"
                  type="range"
                  min={50}
                  max={2000}
                  step={10}
                  value={paretoReq.slo_ttft_ms}
                  onChange={(e) =>
                    setParetoReq({ ...paretoReq, slo_ttft_ms: Number(e.target.value) })
                  }
                />
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="opt-slo-tpot">Target Wait Limit — Between Output Words</label>
                  <span className="slider-val num">{paretoReq.slo_tpot_ms} ms/word</span>
                </div>
                <input
                  id="opt-slo-tpot"
                  type="range"
                  min={5}
                  max={150}
                  step={1}
                  value={paretoReq.slo_tpot_ms}
                  onChange={(e) =>
                    setParetoReq({ ...paretoReq, slo_tpot_ms: Number(e.target.value) })
                  }
                />
              </div>

              <button
                type="button"
                className="cta rust"
                disabled={paretoLoading}
                data-testid="run-pareto-btn"
                onClick={() => void executePareto(paretoReq)}
                style={{ width: "100%", marginTop: 18 }}
              >
                {paretoLoading ? "Sweeping 24 Setups…" : "Sweep 24 Setups"}
              </button>

              {/* Summary Card */}
              <div
                className="card"
                data-testid="pareto-summary"
                style={{ marginTop: 18, background: "var(--card)", padding: 16 }}
              >
                <p className="eyebrow">Trade-Off Curve Summary</p>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                    gap: 8,
                    marginTop: 4,
                  }}
                >
                  <div>
                    <div className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                      SETUPS TESTED
                    </div>
                    <div className="num" style={{ fontFamily: "var(--font-display)", fontSize: 22 }}>
                      {frontier ? frontier.total_candidates : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                      BEST TRADE-OFFS
                    </div>
                    <div
                      className="num"
                      style={{ fontFamily: "var(--font-display)", fontSize: 22, color: "var(--rust)" }}
                    >
                      {frontier ? frontier.pareto_count : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                      MEETS WAIT LIMIT
                    </div>
                    <div
                      className="num"
                      style={{ fontFamily: "var(--font-display)", fontSize: 22, color: "var(--ink)" }}
                    >
                      {frontier ? frontier.passing_count : "—"}
                    </div>
                  </div>
                </div>

                <div style={{ borderTop: "1px solid var(--line)", paddingTop: 10 }}>
                  <div className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                    RECOMMENDED (CHEAPEST MEETING WAIT LIMIT)
                  </div>
                  <div
                    className="mono"
                    style={{ fontSize: 14, fontWeight: 500, color: "var(--ink)", marginTop: 4 }}
                  >
                    {recommended ? recommended.label : "No setup meets the current wait limit"}
                  </div>
                </div>

                {frontier?.smallest_physical_experiment && (
                  <div style={{ borderTop: "1px solid var(--line)", paddingTop: 10 }}>
                    <div className="mono" style={{ fontSize: 14, color: "var(--rust)" }}>
                      SMALLEST PHYSICAL EXPERIMENT
                    </div>
                    <p style={{ fontSize: 14, color: "var(--ink)", marginTop: 4 }}>
                      {frontier.smallest_physical_experiment}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Right SVG Trade-Off Scatter Plot + Selected Inspector + Table */}
            <div style={{ display: "flex", flexDirection: "column", gap: 20, minWidth: 0 }}>
              {paretoError && (
                <div className="notice" style={{ borderColor: "var(--err)", color: "var(--err)" }}>
                  <strong>Sweep Error:</strong> {paretoError}
                </div>
              )}

              <div className="sheet">
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    marginBottom: 14,
                  }}
                >
                  <div>
                    <p className="eyebrow">Cost vs. Worst-Case Wait</p>
                    <h3 style={{ fontSize: 24, marginTop: 2 }}>
                      Best Cost-vs-Speed Trade-Off Curve (24 Setups)
                    </h3>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <span className="badge rust">Rust = Best Trade-Off Curve</span>
                    <span className="badge ok">Green Ring = Recommended</span>
                  </div>
                </div>

                {/* Inline Vector SVG Cost-vs-Speed Scatter Plot */}
                <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "896px" }}><svg
                  viewBox={`0 0 ${plot.W} ${plot.H}`}
                  width={plot.W}
                  height={plot.H}
                  role="img"
                  aria-label="Best cost-vs-speed trade-off scatter plot of cost per million tokens versus wait before first word"
                  data-testid="pareto-scatter-svg"
                  style={{
                    width: "100%",
                    height: "auto",
                    background: "var(--card)",
                    borderRadius: 6,
                    border: "1px solid var(--line)",
                  }}
                >
                  {/* Gridlines */}
                  {plot.yTicks.map((yt, i) => {
                    const y = plot.yOf(yt);
                    return (
                      <g key={`y-${i}`}>
                        <line
                          x1={plot.padL}
                          y1={y}
                          x2={plot.W - plot.padR}
                          y2={y}
                          stroke="var(--line)"
                          strokeWidth="1"
                        />
                        <text
                          x={plot.padL - 8}
                          y={y + 4}
                          textAnchor="end"
                          fontFamily="JetBrains Mono, monospace"
                          fontSize="10"
                          fill="var(--mute)"
                        >
                          {Math.round(yt)}
                        </text>
                      </g>
                    );
                  })}

                  {plot.xTicks.map((xt, i) => {
                    const x = plot.xOf(xt);
                    return (
                      <g key={`x-${i}`}>
                        <line
                          x1={x}
                          y1={plot.padT}
                          x2={x}
                          y2={plot.H - plot.padB}
                          stroke="var(--line)"
                          strokeWidth="1"
                        />
                        <text
                          x={x}
                          y={plot.H - plot.padB + 16}
                          textAnchor="middle"
                          fontFamily="JetBrains Mono, monospace"
                          fontSize="10"
                          fill="var(--mute)"
                        >
                          ${xt.toFixed(2)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Axes */}
                  <line
                    x1={plot.padL}
                    y1={plot.padT}
                    x2={plot.padL}
                    y2={plot.H - plot.padB}
                    stroke="var(--ink)"
                    strokeWidth="1.5"
                  />
                  <line
                    x1={plot.padL}
                    y1={plot.H - plot.padB}
                    x2={plot.W - plot.padR}
                    y2={plot.H - plot.padB}
                    stroke="var(--ink)"
                    strokeWidth="1.5"
                  />

                  {/* Axis Titles */}
                  <text
                    x={plot.padL + plot.plotW / 2}
                    y={plot.H - 10}
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="11"
                    fill="var(--ink)"
                  >
                    BLENDED COST ($ / 1M WORDS) →
                  </text>
                  <text
                    x={16}
                    y={plot.padT + plot.plotH / 2}
                    textAnchor="middle"
                    transform={`rotate(-90 16 ${plot.padT + plot.plotH / 2})`}
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="11"
                    fill="var(--ink)"
                  >
                    WAIT BEFORE FIRST WORD (MS)
                  </text>

                  {/* Horizontal Dashed Target Wait Limit Line */}
                  {(() => {
                    const sloY = plot.yOf(plot.sloLine);
                    return (
                      <g>
                        <line
                          x1={plot.padL}
                          y1={sloY}
                          x2={plot.W - plot.padR}
                          y2={sloY}
                          stroke="var(--ink)"
                          strokeWidth="1.5"
                          strokeDasharray="6 4"
                        />
                        <text
                          x={plot.W - plot.padR - 4}
                          y={Math.max(plot.padT + 12, sloY - 6)}
                          textAnchor="end"
                          fontFamily="JetBrains Mono, monospace"
                          fontSize="10"
                          fontWeight="500"
                          fill="var(--ink)"
                        >
                          TARGET WAIT LIMIT: {plot.sloLine} ms
                        </text>
                      </g>
                    );
                  })()}

                  {/* Rust Polyline connecting best trade-off points */}
                  {plot.paretoPoints.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="var(--rust)"
                      strokeWidth="2.2"
                      points={plot.polylinePts}
                    />
                  )}

                  {/* Candidate Dots (Dominated first, then best trade-off on top) */}
                  {candidates
                    .slice()
                    .sort((a, b) => Number(a.is_pareto_optimal) - Number(b.is_pareto_optimal))
                    .map((c) => {
                      const cx = plot.xOf(c.e2e_blended_cost_per_m_usd);
                      const cy = plot.yOf(c.e2e_ttft_p99_ms);
                      const isRec = recommended?.label === c.label;
                      const isSel = selectedCandidate?.label === c.label;
                      return (
                        <g
                          key={c.label}
                          style={{ cursor: "pointer" }}
                          onClick={() => setSelectedLabel(c.label)}
                        >
                          <title>
                            {`${c.label} · Cost $${c.e2e_blended_cost_per_m_usd.toFixed(3)}/1M · Wait before first word ${c.e2e_ttft_p99_ms.toFixed(1)} ms · Wait between words ${c.e2e_tpot_p99_ms.toFixed(2)} ms`}
                          </title>
                          {isSel && (
                            <circle
                              cx={cx}
                              cy={cy}
                              r={13}
                              fill="none"
                              stroke="var(--ink)"
                              strokeWidth="1.5"
                              strokeDasharray="3 2"
                            />
                          )}
                          {isRec && (
                            <circle
                              cx={cx}
                              cy={cy}
                              r={10}
                              fill="none"
                              stroke="var(--ink)"
                              strokeWidth="2.5"
                            />
                          )}
                          <circle
                            cx={cx}
                            cy={cy}
                            r={c.is_pareto_optimal ? 6.5 : 4.8}
                            fill={c.is_pareto_optimal ? "var(--rust)" : "var(--line-strong)"}
                            stroke="var(--card)"
                            strokeWidth="1.2"
                          />
                        </g>
                      );
                    })}
                </svg></div>

                {/* Highlighted Candidate Inspector */}
                {selectedCandidate && (
                  <div
                    className="notice falsifier"
                    data-testid="selected-candidate-callout"
                    style={{ marginTop: 16 }}
                  >
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <span className="eyebrow" style={{ color: "var(--rust)" }}>
                        Selected Setup · Click any dot or row to inspect
                      </span>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {selectedCandidate.is_pareto_optimal && (
                          <span className="badge rust">BEST TRADE-OFF</span>
                        )}
                        {recommended?.label === selectedCandidate.label && (
                          <span className="badge ok">RECOMMENDED</span>
                        )}
                        <span className={`badge ${verdictTone(selectedCandidate.slo_verdict)}`}>
                          {selectedCandidate.slo_verdict}
                        </span>
                      </div>
                    </div>
                    <p
                      className="mono"
                      style={{ margin: "8px 0 6px", fontSize: 14, fontWeight: 500, color: "var(--ink)" }}
                    >
                      {selectedCandidate.label}
                    </p>
                    <p className="mono" style={{ margin: 0, fontSize: 14, color: "var(--mute)" }}>
                      Layout:{" "}
                      <strong>
                        {selectedCandidate.mode === "disaggregated_xpyd"
                          ? "Split prompt/word chips"
                          : "Shared chips"}
                      </strong>{" "}
                      · Small-model share: <strong>{selectedCandidate.slm_share_pct}%</strong> ·
                      Precision: <strong>{selectedCandidate.quant_bits}-bit</strong> · Server
                      Network Link: <strong>{selectedCandidate.link_gbps} Gbps</strong> · First
                      word: <strong>{selectedCandidate.e2e_ttft_p99_ms.toFixed(1)} ms</strong> ·
                      Between words: <strong>{selectedCandidate.e2e_tpot_p99_ms.toFixed(2)} ms</strong>{" "}
                      · Cost:{" "}
                      <strong>${selectedCandidate.e2e_blended_cost_per_m_usd.toFixed(3)}/1M</strong>{" "}
                      · Bottleneck: <strong>{selectedCandidate.dominant_bottleneck_layer}</strong>
                    </p>
                  </div>
                )}

                {/* 24-Candidate Interactive Table */}
                <div className="tbl-wrap" style={{ marginTop: 16, maxHeight: 320, overflowY: "auto" }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Server Setup</th>
                        <th>Cost / 1M</th>
                        <th>Wait Before First Word</th>
                        <th>Wait Between Output Words</th>
                        <th>Target Wait Limit</th>
                        <th>Trade-Off Rank</th>
                      </tr>
                    </thead>
                    <tbody>
                      {candidates.map((c) => {
                        const isSel = selectedCandidate?.label === c.label;
                        const isRec = recommended?.label === c.label;
                        return (
                          <tr
                            key={c.label}
                            onClick={() => setSelectedLabel(c.label)}
                            style={{
                              cursor: "pointer",
                              background: isSel ? "var(--sand)" : undefined,
                            }}
                          >
                            <td className="mono" style={{ fontSize: 14 }}>
                              <strong>{c.label}</strong>
                              <div style={{ fontSize: 14, color: "var(--mute)" }}>
                                {c.dominant_bottleneck_layer}
                              </div>
                            </td>
                            <td className="mono num">${c.e2e_blended_cost_per_m_usd.toFixed(3)}</td>
                            <td className="mono num">{c.e2e_ttft_p99_ms.toFixed(1)} ms</td>
                            <td className="mono num">{c.e2e_tpot_p99_ms.toFixed(2)} ms</td>
                            <td>
                              <span className={`badge ${verdictTone(c.slo_verdict)}`}>
                                {c.slo_verdict}
                              </span>
                            </td>
                            <td>
                              {isRec ? (
                                <span className="badge ok">RECOMMENDED</span>
                              ) : c.is_pareto_optimal ? (
                                <span className="badge rust">BEST TRADE-OFF</span>
                              ) : (
                                <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                                  slower or pricier
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section B: Side-by-Side A/B Comparison */}
      <section className="band band-sand">
        <div className="wrap">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "flex-end",
              gap: 16,
              marginBottom: 24,
            }}
          >
            <div>
              <p className="eyebrow">Section B · Side-by-Side A/B Comparison</p>
              <h2 style={{ marginTop: 4 }}>
                <Accent text="Compare *Baseline A* against *Candidate B* and stamp a receipt." />
              </h2>
              <p className="lead">
                Evaluate two concrete server setups side-by-side under the same traffic load,
                inspect wait-before-first-word, wait-between-words, and cost changes, and log a
                tamper-evident SHA-256 comparison receipt to the audit ledger.
              </p>
            </div>
            <button
              type="button"
              className="cta rust"
              disabled={compareLoading}
              data-testid="run-compare-btn"
              onClick={() => void executeCompare(baselineA, candidateB)}
            >
              {compareLoading ? "Comparing A vs B…" : "Compare A vs B & Stamp Receipt"}
            </button>
          </div>

          {/* Editable A vs B Cards */}
          <div className="grid g2" style={{ marginBottom: 24 }}>
            {/* Baseline A Card */}
            <div className="sheet">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <div>
                  <p className="eyebrow">Current Setup</p>
                  <h3 style={{ fontSize: 22, marginTop: 4 }}>Baseline A</h3>
                </div>
                <span className="badge">BASELINE A</span>
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="base-mode">Server Chip Layout</label>
                  <span className="slider-val">
                    {baselineA.mode === "disaggregated_xpyd"
                      ? "Split prompt/word chips"
                      : "Shared chips"}
                  </span>
                </div>
                <select
                  id="base-mode"
                  value={baselineA.mode}
                  onChange={(e) =>
                    setBaselineA({
                      ...baselineA,
                      mode: e.target.value as PipelineSimulateRequest["mode"],
                    })
                  }
                >
                  <option value="colocated">Shared chips (reading and writing on same chip)</option>
                  <option value="disaggregated_xpyd">
                    Split prompt-reading and word-writing chips
                  </option>
                </select>
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="base-slm">Traffic Handled by Small Model</label>
                  <span className="slider-val num">{baselineA.slm_share_pct}%</span>
                </div>
                <input
                  id="base-slm"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={baselineA.slm_share_pct}
                  onChange={(e) =>
                    setBaselineA({ ...baselineA, slm_share_pct: Number(e.target.value) })
                  }
                />
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="base-quant">Model Weight Size (Bits per Number)</label>
                  <span className="slider-val num">{baselineA.quant_bits}-bit</span>
                </div>
                <select
                  id="base-quant"
                  value={baselineA.quant_bits}
                  onChange={(e) =>
                    setBaselineA({
                      ...baselineA,
                      quant_bits: Number(e.target.value) as 4 | 8 | 16,
                    })
                  }
                >
                  <option value={16}>16-bit (Full baseline size)</option>
                  <option value={8}>8-bit (Half memory size)</option>
                  <option value={4}>4-bit (Quarter memory size)</option>
                </select>
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="base-link">Server Network Link Speed</label>
                  <span className="slider-val num">{baselineA.link_gbps} Gbps</span>
                </div>
                <input
                  id="base-link"
                  type="range"
                  min={100}
                  max={1600}
                  step={100}
                  value={baselineA.link_gbps}
                  onChange={(e) =>
                    setBaselineA({ ...baselineA, link_gbps: Number(e.target.value) })
                  }
                />
              </div>
            </div>

            {/* Candidate B Card */}
            <div className="sheet">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <div>
                  <p className="eyebrow">Proposed Upgrade</p>
                  <h3 style={{ fontSize: 22, marginTop: 4 }}>Candidate B</h3>
                </div>
                <span className="badge rust">CANDIDATE B</span>
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="cand-mode">Server Chip Layout</label>
                  <span className="slider-val">
                    {candidateB.mode === "disaggregated_xpyd"
                      ? "Split prompt/word chips"
                      : "Shared chips"}
                  </span>
                </div>
                <select
                  id="cand-mode"
                  value={candidateB.mode}
                  onChange={(e) =>
                    setCandidateB({
                      ...candidateB,
                      mode: e.target.value as PipelineSimulateRequest["mode"],
                    })
                  }
                >
                  <option value="disaggregated_xpyd">
                    Split prompt-reading and word-writing chips
                  </option>
                  <option value="colocated">Shared chips (reading and writing on same chip)</option>
                </select>
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="cand-slm">Traffic Handled by Small Model</label>
                  <span className="slider-val num">{candidateB.slm_share_pct}%</span>
                </div>
                <input
                  id="cand-slm"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={candidateB.slm_share_pct}
                  onChange={(e) =>
                    setCandidateB({ ...candidateB, slm_share_pct: Number(e.target.value) })
                  }
                />
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="cand-quant">Model Weight Size (Bits per Number)</label>
                  <span className="slider-val num">{candidateB.quant_bits}-bit</span>
                </div>
                <select
                  id="cand-quant"
                  value={candidateB.quant_bits}
                  onChange={(e) =>
                    setCandidateB({
                      ...candidateB,
                      quant_bits: Number(e.target.value) as 4 | 8 | 16,
                    })
                  }
                >
                  <option value={4}>4-bit (Quarter memory size)</option>
                  <option value={8}>8-bit (Half memory size)</option>
                  <option value={16}>16-bit (Full baseline size)</option>
                </select>
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="cand-link">Server Network Link Speed</label>
                  <span className="slider-val num">{candidateB.link_gbps} Gbps</span>
                </div>
                <input
                  id="cand-link"
                  type="range"
                  min={100}
                  max={1600}
                  step={100}
                  value={candidateB.link_gbps}
                  onChange={(e) =>
                    setCandidateB({ ...candidateB, link_gbps: Number(e.target.value) })
                  }
                />
              </div>
            </div>
          </div>

          {compareError && (
            <div className="notice" style={{ marginBottom: 20, borderColor: "var(--err)", color: "var(--err)" }}>
              <strong>Comparison Error:</strong> {compareError}
            </div>
          )}

          {/* Side-by-Side A/B Comparison Verdict + Deltas + Receipt */}
          <div className="sheet">
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                marginBottom: 18,
              }}
            >
              <div>
                <p className="eyebrow">Side-by-Side A/B Comparison Result</p>
                <h3 style={{ fontSize: 24, marginTop: 2 }}>Baseline A → Candidate B Change</h3>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                {cmp?.slo_transition && (
                  <span className="badge" data-testid="compare-slo-transition">
                    Wait Limit: {cmp.slo_transition}
                  </span>
                )}
                <span
                  className={`badge ${cmp ? verdictTone(cmp.winner_verdict) : ""}`}
                  data-testid="compare-verdict"
                >
                  {cmp ? cmp.winner_verdict : "PENDING"}
                </span>
              </div>
            </div>

            <div className="grid g4" style={{ marginBottom: 18 }}>
              <div className="card" style={{ padding: 14 }}>
                <span className="eyebrow">Wait Before First Word Change</span>
                <strong
                  className="num"
                  style={{
                    fontSize: 24,
                    fontFamily: "var(--font-display)",
                    color: cmp && cmp.ttft_delta_ms <= 0 ? "var(--ink)" : "var(--err)",
                  }}
                >
                  {cmp ? formatSigned(cmp.ttft_delta_ms, 1, " ms") : "—"}
                </strong>
                <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                  {cmp ? `${formatSigned(cmp.ttft_change_pct, 1, "%")} vs A` : "—"}
                </span>
              </div>

              <div className="card" style={{ padding: 14 }}>
                <span className="eyebrow">Wait Between Output Words Change</span>
                <strong
                  className="num"
                  style={{
                    fontSize: 24,
                    fontFamily: "var(--font-display)",
                    color: cmp && cmp.tpot_delta_ms <= 0 ? "var(--ink)" : "var(--err)",
                  }}
                >
                  {cmp ? formatSigned(cmp.tpot_delta_ms, 2, " ms") : "—"}
                </strong>
                <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                  {cmp ? `${formatSigned(cmp.tpot_change_pct, 1, "%")} vs A` : "—"}
                </span>
              </div>

              <div className="card" style={{ padding: 14 }}>
                <span className="eyebrow">Cost / 1M Words Change</span>
                <strong
                  className="num"
                  style={{
                    fontSize: 24,
                    fontFamily: "var(--font-display)",
                    color: cmp && cmp.cost_delta_usd_per_m <= 0 ? "var(--ink)" : "var(--err)",
                  }}
                >
                  {cmp ? `${cmp.cost_delta_usd_per_m > 0 ? "+" : "-"}$${Math.abs(cmp.cost_delta_usd_per_m).toFixed(3)}` : "—"}
                </strong>
                <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                  {cmp ? `${formatSigned(cmp.cost_change_pct, 1, "%")} vs A` : "—"}
                </span>
              </div>

              <div className="card" style={{ padding: 14 }}>
                <span className="eyebrow">Annualized Cost Change</span>
                <strong
                  className="num"
                  style={{
                    fontSize: 24,
                    fontFamily: "var(--font-display)",
                    color: cmp && cmp.estimated_annual_cost_delta_usd <= 0 ? "var(--ink)" : "var(--err)",
                  }}
                >
                  {cmp ? formatAnnualUsd(cmp.estimated_annual_cost_delta_usd) : "—"}
                </strong>
                <span className="mono" style={{ fontSize: 14, color: "var(--rust)" }}>
                  Zero-GPU extrapolation
                </span>
              </div>
            </div>

            {cmp?.smallest_physical_experiment && (
              <div className="notice falsifier" style={{ marginBottom: 18 }}>
                <p className="eyebrow" style={{ color: "var(--rust)" }}>
                  Smallest Physical Experiment (Before Committing Hardware)
                </p>
                <p style={{ margin: "6px 0 0", fontSize: 14, color: "var(--ink)" }}>
                  {cmp.smallest_physical_experiment}
                </p>
              </div>
            )}

            {/* Stamped SHA-256 Comparison Receipt */}
            <div className="receipt-box" data-testid="compare-receipt">
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  gap: 8,
                }}
              >
                <strong>SIDE-BY-SIDE A/B COMPARISON RECEIPT</strong>
                <span>
                  hardware_validated: {String(cmp?.hardware_validated ?? false)} · claims_allowed:{" "}
                  {String(cmp?.claims_allowed ?? false)}
                </span>
              </div>
              <div>
                receipt_id: <strong data-testid="compare-receipt-id">{cmpRcptId}</strong>
              </div>
              <div className="receipt-hash" data-testid="compare-receipt-sha256">
                sha256: {cmpRcptSha}
              </div>
              {compareResp?.ledger_head && (
                <div style={{ color: "var(--mute)", wordBreak: "break-all" }}>
                  ledger_head:{" "}
                  {typeof compareResp.ledger_head === "string"
                    ? `${compareResp.ledger_head.slice(0, 24)}…`
                    : `#${compareResp.ledger_head.index} · ${compareResp.ledger_head.entry_hash.slice(0, 24)}…`}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
