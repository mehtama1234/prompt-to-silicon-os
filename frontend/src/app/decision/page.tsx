"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Accent, TitleBlock } from "@/components/Chrome";
import {
  createRollout,
  runPreflightDecision,
  type CreateRolloutResponse,
  type LedgerHeadSummary,
  type PreflightDecisionRequest,
  type PreflightDecisionResponse,
  type PreflightInvariant,
  type ReceiptPayload,
} from "@/lib/api";

const RADAR_AXES = [
  { keyword: "serving", label: "Serving Speed" },
  { keyword: "fabric", label: "Server Network" },
  { keyword: "edge", label: "Edge & Control" },
  { keyword: "mech", label: "Model Safety" },
  { keyword: "audit", label: "Audit & Review" },
] as const;

const PRESET_PASS: PreflightDecisionRequest = {
  candidate_name: "Split Chips + 70% Small Model + Pruned Planner + Safe Detector",
  workspace_id: "prod-canary-us-west",
  qps: 240,
  prompt_tokens: 2048,
  slm_share_pct: 70,
  mode: "disaggregated_xpyd",
  link_gbps: 400,
  rtt_ms: 0.5,
  rpki_enabled: true,
  num_views: 6,
  kv_compression_mode: "hybrid_selective",
  expert_mode: "plugin_pruned_at_inference",
  target_hz: 10,
  gpu_tier: "thor_128gb",
  steering_strength: 1.0,
  opt_pressure_steps: 0,
  dark_matter_fraction: 0.15,
};

const PRESET_SAFETY_BLOCK: PreflightDecisionRequest = {
  ...PRESET_PASS,
  candidate_name: "Safety Detector Blinded by 92.4° Signal Turn (150 steps)",
  steering_strength: 6.0,
  opt_pressure_steps: 150,
  dark_matter_fraction: 0.35,
};

const PRESET_SLO_BLOCK: PreflightDecisionRequest = {
  candidate_name: "Unpruned Vision Expert + Slow 50 Gbps Network",
  workspace_id: "prod-canary-us-west",
  qps: 480,
  prompt_tokens: 8192,
  slm_share_pct: 10,
  mode: "colocated",
  link_gbps: 50,
  rtt_ms: 8.0,
  rpki_enabled: false,
  num_views: 12,
  kv_compression_mode: "full_kv",
  expert_mode: "always_on_visual_expert",
  target_hz: 20,
  gpu_tier: "orin_agx_64gb",
  steering_strength: 1.0,
  opt_pressure_steps: 0,
  dark_matter_fraction: 0.15,
};

function verdictTone(verdict: string): "ok" | "warn" | "err" {
  const upper = verdict.toUpperCase();
  if (upper === "GO_FOR_CANARY" || upper.includes("PASS")) return "ok";
  if (upper === "HOLD_FOR_CALIBRATION" || upper.includes("HOLD") || upper.includes("WARN")) {
    return "warn";
  }
  return "err";
}

function formatReceiptHash(receipt: ReceiptPayload | null | undefined): string {
  if (!receipt) return "—";
  const raw = receipt.sha256 || receipt.payload_sha256 || receipt.entry_hash || "";
  if (!raw) return "—";
  return raw.startsWith("sha256:") ? raw : `sha256:${raw}`;
}

function formatLedgerHead(head: LedgerHeadSummary | string | null | undefined): string {
  if (!head) return "—";
  if (typeof head === "string") return head;
  const h = head.entry_hash || "";
  return `#${head.index} · ${h.startsWith("sha256:") ? h : `sha256:${h}`}`;
}

function normalizeScore(score: number | undefined): number {
  if (typeof score !== "number" || !Number.isFinite(score)) return 0;
  return Math.max(0, Math.min(100, score));
}

function mapInvariantsToAxes(invariants: PreflightInvariant[] | undefined): {
  label: string;
  score: number;
  ok: boolean;
}[] {
  const list = invariants || [];
  return RADAR_AXES.map((axis, idx) => {
    const matched =
      list.find((inv) => inv.name.toLowerCase().includes(axis.keyword)) || list[idx];
    return {
      label: axis.label,
      score: matched ? normalizeScore(matched.score_0_to_100) : 0,
      ok: matched ? Boolean(matched.ok) : false,
    };
  });
}

function PreflightRadarSvg({
  invariants,
  allPass,
  passedCount,
}: {
  invariants: PreflightInvariant[] | undefined;
  allPass: boolean;
  passedCount: number;
}) {
  const W = 540;
  const H = 360;
  const cx = 270;
  const cy = 192;
  const maxR = 116;

  const axes = mapInvariantsToAxes(invariants);
  const rings = [20, 40, 60, 80, 100];

  const pointAt = (axisIdx: number, pct: number) => {
    const angle = -Math.PI / 2 + (axisIdx * 2 * Math.PI) / 5;
    const r = (pct / 100) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      angle,
    };
  };

  const ringPolygon = (pct: number) =>
    RADAR_AXES.map((_, i) => {
      const p = pointAt(i, pct);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(" ");

  const dataPoints = axes.map((axis, i) => ({
    ...axis,
    ...pointAt(i, axis.score),
  }));

  const dataPolygon = dataPoints
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");

  const accentStroke = allPass ? "var(--ink)" : "var(--rust)";
  const accentFill = allPass ? "color-mix(in srgb, var(--ink) 22%, transparent)" : "color-mix(in srgb, var(--rust) 22%, transparent)";

  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "840px" }}><svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-label={`5-Check Pre-Flight Scorecard showing ${passedCount} of 5 checks passing`}
      data-testid="preflight-radar-svg"
      style={{ display: "block", width: "100%", height: "auto" }}
    >
      <rect
        x="1"
        y="1"
        width={W - 2}
        height={H - 2}
        rx="5"
        fill="var(--card)"
        stroke="var(--line)"
        strokeWidth="1.25"
      />

      {/* Architectural header */}
      <text
        x="16"
        y="24"
        fill="var(--mute)"
        fontFamily="JetBrains Mono, monospace"
        fontSize="10"
        letterSpacing="0.8"
      >
        FIG 10.1 · 5-CHECK PRE-FLIGHT SCORECARD ({passedCount}/5 PASS)
      </text>
      <line x1="16" y1="34" x2={W - 16} y2="34" stroke="var(--line)" strokeWidth="1" />

      {/* Concentric warm-sand pentagons */}
      {rings.map((ring) => (
        <polygon
          key={ring}
          points={ringPolygon(ring)}
          fill={ring === 100 ? "var(--card)" : ring === 60 ? "var(--sand)" : "none"}
          fillOpacity={ring === 100 ? 0.55 : ring === 60 ? 0.45 : 0}
          stroke="var(--line)"
          strokeWidth={ring === 100 ? "1.4" : "1"}
          strokeDasharray={ring === 100 ? undefined : "3 3"}
        />
      ))}

      {/* Axis spokes */}
      {RADAR_AXES.map((axis, idx) => {
        const tip = pointAt(idx, 100);
        return (
          <line
            key={axis.label}
            x1={cx}
            y1={cy}
            x2={tip.x}
            y2={tip.y}
            stroke="var(--line)"
            strokeWidth="1"
          />
        );
      })}

      {/* Scale tick labels along top axis */}
      {[40, 80, 100].map((tick) => {
        const pt = pointAt(0, tick);
        return (
          <text
            key={tick}
            x={pt.x + 5}
            y={pt.y + 3}
            fill="var(--mute)"
            fontFamily="JetBrains Mono, monospace"
            fontSize="9"
          >
            {tick}
          </text>
        );
      })}

      {/* Data polygon */}
      <polygon
        points={dataPolygon}
        fill={accentFill}
        stroke={accentStroke}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Vertex dots and axis labels */}
      {dataPoints.map((pt, idx) => {
        const labelPt = pointAt(idx, 126);
        const anchor =
          idx === 0 ? "middle" : idx === 1 || idx === 2 ? "start" : "end";
        const labelDx = idx === 0 ? 0 : idx === 1 || idx === 2 ? 6 : -6;
        const labelDy = idx === 0 ? -8 : idx === 2 || idx === 3 ? 12 : 2;
        const dotColor = pt.ok ? "var(--ink)" : "var(--err)";

        return (
          <g key={pt.label}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r="5"
              fill={dotColor}
              stroke="var(--card)"
              strokeWidth="1.5"
            />
            <text
              x={labelPt.x + labelDx}
              y={labelPt.y + labelDy}
              textAnchor={anchor}
              fill="var(--ink)"
              fontFamily="JetBrains Mono, monospace"
              fontSize="11"
              fontWeight="500"
            >
              {pt.label}
            </text>
            <text
              x={labelPt.x + labelDx}
              y={labelPt.y + labelDy + 14}
              textAnchor={anchor}
              fill={dotColor}
              fontFamily="JetBrains Mono, monospace"
              fontSize="10"
            >
              {Math.round(pt.score)}/100 · {pt.ok ? "PASS" : "FAIL"}
            </text>
          </g>
        );
      })}

      {/* Center origin mark */}
      <circle cx={cx} cy={cy} r="3" fill="var(--espresso)" />

      {/* Bottom legend strip */}
      <line x1="16" y1={H - 30} x2={W - 16} y2={H - 30} stroke="var(--line)" strokeWidth="1" />
      <rect x="16" y={H - 21} width="10" height="10" rx="2" fill={accentStroke} />
      <text
        x="32"
        y={H - 12}
        fill="var(--mute)"
        fontFamily="JetBrains Mono, monospace"
        fontSize="10"
      >
        {allPass
          ? "ALL 5 CHECKS PASS · READY FOR STAGED ROLLOUT"
          : "CHECK FAILED · RELEASE BLOCKED UNTIL FIXED"}
      </text>
    </svg></div>
  );
}

export default function Sheet10DecisionPage() {
  const [params, setParams] = useState<PreflightDecisionRequest>(PRESET_PASS);
  const [response, setResponse] = useState<PreflightDecisionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [launching, setLaunching] = useState(false);
  const [launchError, setLaunchError] = useState<string | null>(null);
  const [launchedRollout, setLaunchedRollout] = useState<CreateRolloutResponse | null>(null);

  const evaluate = useCallback(async (req: PreflightDecisionRequest) => {
    setLoading(true);
    setError(null);
    setLaunchError(null);
    setLaunchedRollout(null);
    try {
      const data = await runPreflightDecision(req);
      setResponse(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pre-flight decision request failed.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void evaluate(PRESET_PASS);
  }, [evaluate]);

  const applyPreset = (preset: PreflightDecisionRequest) => {
    setParams(preset);
    void evaluate(preset);
  };

  const handleLaunchCanary = async () => {
    if (!response?.decision?.can_launch_canary) return;
    setLaunching(true);
    setLaunchError(null);
    try {
      const d = response.decision;
      const rcptId = response.receipt?.receipt_id || "preflight";
      const created = await createRollout({
        name: `Canary · ${d.candidate_name}`,
        candidate_label: `${params.mode} · ${params.slm_share_pct}% SLM · ${params.link_gbps}GbE · ${params.expert_mode} (${rcptId})`,
        baseline_label: `baseline · colocated · 0% SLM · 100GbE`,
        guardrails: d.recommended_guardrails,
      });
      setLaunchedRollout(created);
    } catch (err) {
      setLaunchError(err instanceof Error ? err.message : "Failed to launch canary rollout.");
    } finally {
      setLaunching(false);
    }
  };

  const decision = response?.decision;
  const receipt = response?.receipt;
  const verdict = decision?.overall_verdict || "PENDING";
  const tone = verdictTone(verdict);
  const allPass = Boolean(
    decision && (decision.can_launch_canary || decision.passed_invariants_count === 5)
  );
  const canLaunch = Boolean(decision?.can_launch_canary);
  const receiptId = receipt?.receipt_id || "—";
  const receiptSha = formatReceiptHash(receipt);

  return (
    <>
      {/* Dark-ink hero (house style) */}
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
              <p className="eyebrow">
                Sheet 10 / 11 · Pre-Flight Release Check
              </p>
              <h1 style={{ marginTop: 8 }}>
                <Accent text="Pass all *five checks* before sending live user traffic." />
              </h1>
              <p className="lead">
                One failing layer can break speed, memory, or safety across the entire release.
                Every candidate must clear serving speed, server network capacity, edge control
                timing, inside-the-model safety, and audit logging before starting a staged rollout.
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 18 }}>
                <Link href="/rollout" className="cta ghost" prefetch={false}>
                  Sheet 08 · Staged Rollout &amp; Auto-Rollback
                </Link>
                <Link href="/mech-interp" className="cta ghost" prefetch={false}>
                  Sheet 09 · Inside-the-Model Safety Check
                </Link>
                <Link href="/evidence" className="cta ghost" prefetch={false}>
                  Sheet 04 · Evidence &amp; Audit Log
                </Link>
              </div>
            </div>

            <TitleBlock
              sheet="SHEET 10 / 11"
              title="Pre-Flight Release Check"
              rev="REV 9.0"
              date="2026-12"
              status="CPU EQUATIONS"
              dark
            />
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap" style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          {error && (
            <div className="notice" style={{ borderColor: "var(--err)", color: "var(--err)" }}>
              <strong>Error:</strong> {error}
            </div>
          )}

          {/* 3 One-Click Presets + Interactive Control Deck */}
          <div className="sheet" data-testid="preflight-controls">
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 14,
                paddingBottom: 14,
                borderBottom: "1px solid var(--line)",
              }}
            >
              <div>
                <p className="eyebrow">Release Presets &amp; System Settings</p>
                <h2 style={{ fontSize: 24, marginTop: 4 }}>
                  Release Candidate Configuration
                </h2>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                <button
                  type="button"
                  className="cta"
                  disabled={loading}
                  data-testid="preset-preflight-pass"
                  onClick={() => applyPreset(PRESET_PASS)}
                >
                  Ready to Ship (All 5 Checks Pass)
                </button>
                <button
                  type="button"
                  className="cta rust"
                  disabled={loading}
                  data-testid="preset-preflight-safety-block"
                  onClick={() => applyPreset(PRESET_SAFETY_BLOCK)}
                >
                  Safety Detector Blinded (150 steps / 92.4° turn)
                </button>
                <button
                  type="button"
                  className="cta ghost"
                  disabled={loading}
                  data-testid="preset-preflight-slo-block"
                  onClick={() => applyPreset(PRESET_SLO_BLOCK)}
                >
                  Slow Network + Heavy Vision Cost
                </button>
              </div>
            </div>

            <div className="grid g3" style={{ marginTop: 18 }}>
              {/* Candidate Name */}
              <div>
                <label
                  htmlFor="pf-candidate-name"
                  className="eyebrow"
                  style={{ display: "block", marginBottom: 8 }}
                >
                  Candidate Name
                </label>
                <input
                  id="pf-candidate-name"
                  type="text"
                  value={params.candidate_name}
                  onChange={(e) =>
                    setParams((p) => ({ ...p, candidate_name: e.target.value }))
                  }
                />
              </div>

              {/* Serving Mode */}
              <div>
                <label
                  htmlFor="pf-serving-mode"
                  className="eyebrow"
                  style={{ display: "block", marginBottom: 8 }}
                >
                  Chip Split Mode
                </label>
                <select
                  id="pf-serving-mode"
                  value={params.mode}
                  onChange={(e) =>
                    setParams((p) => ({
                      ...p,
                      mode: e.target.value as PreflightDecisionRequest["mode"],
                    }))
                  }
                >
                  <option value="disaggregated_xpyd">
                    Split prompt reading &amp; word writing onto separate chips
                  </option>
                  <option value="colocated">Share chips for prompt reading &amp; word writing</option>
                </select>
              </div>

              {/* QPS + SLM Share */}
              <div>
                <label
                  htmlFor="pf-qps"
                  className="eyebrow"
                  style={{ display: "block", marginBottom: 8 }}
                >
                  Traffic Load: <span className="num">{params.qps} req/s</span> ·{" "}
                  <span className="num">{params.slm_share_pct}% small model</span>
                </label>
                <input
                  id="pf-qps"
                  type="range"
                  min={40}
                  max={600}
                  step={20}
                  value={params.qps}
                  onChange={(e) =>
                    setParams((p) => ({ ...p, qps: Number(e.target.value) }))
                  }
                />
              </div>

              {/* Network Link Gbps */}
              <div>
                <label
                  htmlFor="pf-link"
                  className="eyebrow"
                  style={{ display: "block", marginBottom: 8 }}
                >
                  Server Network: <span className="num">{params.link_gbps} Gbps</span> · Signed Route{" "}
                  {params.rpki_enabled ? "ON" : "OFF"}
                </label>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input
                    id="pf-link"
                    type="range"
                    min={25}
                    max={800}
                    step={25}
                    value={params.link_gbps}
                    onChange={(e) =>
                      setParams((p) => ({ ...p, link_gbps: Number(e.target.value) }))
                    }
                  />
                  <button
                    type="button"
                    className="toggle"
                    aria-pressed={params.rpki_enabled}
                    onClick={() =>
                      setParams((p) => ({ ...p, rpki_enabled: !p.rpki_enabled }))
                    }
                  >
                    Route Check
                  </button>
                </div>
              </div>

              {/* Edge Vision Expert Mode */}
              <div>
                <label
                  htmlFor="pf-expert-mode"
                  className="eyebrow"
                  style={{ display: "block", marginBottom: 8 }}
                >
                  Edge Vision Expert Mode
                </label>
                <select
                  id="pf-expert-mode"
                  value={params.expert_mode}
                  onChange={(e) =>
                    setParams((p) => ({
                      ...p,
                      expert_mode: e.target.value as PreflightDecisionRequest["expert_mode"],
                    }))
                  }
                >
                  <option value="plugin_pruned_at_inference">
                    Removed at runtime (0 ms extra wait)
                  </option>
                  <option value="always_on_visual_expert">
                    Always running (heavy extra wait)
                  </option>
                  <option value="no_visual_expert">No vision expert</option>
                </select>
              </div>

              {/* Safety Training Pressure Steps */}
              <div>
                <label
                  htmlFor="pf-opt-steps"
                  className="eyebrow"
                  style={{ display: "block", marginBottom: 8 }}
                >
                  Safety Training Pressure: <span className="num">{params.opt_pressure_steps} steps</span> ·
                  Push <span className="num">{params.steering_strength.toFixed(1)}×</span>
                </label>
                <input
                  id="pf-opt-steps"
                  type="range"
                  min={0}
                  max={150}
                  step={5}
                  value={params.opt_pressure_steps}
                  onChange={(e) =>
                    setParams((p) => ({
                      ...p,
                      opt_pressure_steps: Number(e.target.value),
                    }))
                  }
                />
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                marginTop: 18,
                paddingTop: 14,
                borderTop: "1px solid var(--line)",
              }}
            >
              <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                Chip: {params.gpu_tier} · Memory mode: {params.kv_compression_mode} · Views:{" "}
                {params.num_views} · Target: {params.target_hz} Hz · Unmodeled bypass:{" "}
                {Math.round(params.dark_matter_fraction * 100)}%
              </span>
              <button
                type="button"
                className="cta"
                disabled={loading}
                data-testid="run-preflight-btn"
                onClick={() => void evaluate(params)}
              >
                {loading
                  ? "Checking All 5 Layers…"
                  : "Run Pre-Flight Check & Stamp Receipt"}
              </button>
            </div>
          </div>

          {/* Release Decision + 1-Click Staged Rollout Banner */}
          <div className="sheet">
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 14,
                paddingBottom: 16,
                borderBottom: "1px solid var(--line)",
              }}
            >
              <div>
                <p className="eyebrow">Release Decision</p>
                <h2 style={{ fontSize: 26, marginTop: 4 }}>
                  {decision?.candidate_name || params.candidate_name}
                </h2>
                <p className="mono" style={{ fontSize: 14, color: "var(--mute)", margin: "6px 0 0" }}>
                  Workspace: {decision?.workspace_id || params.workspace_id} · Checks Passed:{" "}
                  {decision ? `${decision.passed_invariants_count} / 5` : "—"}
                </p>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
                <span className={`badge ${tone}`} data-testid="preflight-verdict">
                  {verdict}
                </span>

                <button
                  type="button"
                  className={canLaunch ? "cta" : "cta ghost"}
                  disabled={!canLaunch || launching || loading}
                  data-testid="launch-canary-from-decision"
                  onClick={() => void handleLaunchCanary()}
                  style={
                    !canLaunch
                      ? {
                          opacity: 0.6,
                          cursor: "not-allowed",
                        }
                      : undefined
                  }
                >
                  {launching
                    ? "Starting Staged Rollout…"
                    : canLaunch
                    ? "Start Staged Rollout from Receipt"
                    : "Blocked until all 5 checks pass"}
                </button>
              </div>
            </div>

            {!canLaunch && decision && decision.failed_invariants.length > 0 && (
              <div
                className="notice"
                style={{
                  marginTop: 14,
                  borderColor: "var(--err)",
                  background: "var(--err-wash)",
                  color: "var(--ink)",
                }}
              >
                <strong style={{ color: "var(--err)" }}>Staged Rollout Blocked:</strong> Failing
                checks ({decision.failed_invariants.join(", ")}) must pass before starting{" "}
                <code>SHADOW_0PCT</code>.
              </div>
            )}

            {launchError && (
              <div
                className="notice"
                style={{ marginTop: 14, borderColor: "var(--err)", color: "var(--err)" }}
              >
                <strong>Launch Error:</strong> {launchError}
              </div>
            )}

            {launchedRollout && (
              <div
                className="notice"
                data-testid="launched-rollout-banner"
                style={{
                  marginTop: 14,
                  borderColor: "var(--ink)",
                  background: "color-mix(in srgb, var(--ink) 8%, transparent)",
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 14,
                }}
              >
                <div>
                  <p className="eyebrow" style={{ color: "var(--ink)" }}>
                    Staged Rollout Created
                  </p>
                  <p style={{ margin: "4px 0 0", color: "var(--ink)" }}>
                    <strong>{launchedRollout.rollout.name}</strong> initialized at{" "}
                    <code className="mono">{launchedRollout.rollout.stage}</code> (ID:{" "}
                    <code className="mono">{launchedRollout.rollout.id}</code>) with automatic
                    rollback limits attached.
                  </p>
                </div>
                <Link href="/rollout" className="cta" prefetch={false}>
                  Open Staged Rollout (/rollout)
                </Link>
              </div>
            )}
          </div>

          {/* 5-Check Radar SVG + Smallest Unblocking Test & Rollback Limits */}
          <div className="grid g2">
            <div className="sheet" style={{ padding: 16 }}>
              <PreflightRadarSvg
                invariants={decision?.invariants}
                allPass={allPass}
                passedCount={decision?.passed_invariants_count ?? 0}
              />
            </div>

            <div className="sheet" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <p className="eyebrow" style={{ color: "var(--rust)" }}>
                  Smallest Unblocking Test
                </p>
                <h3 style={{ marginTop: 6 }}>Next Physical or Safety Fix</h3>
                <p
                  data-testid="preflight-unblocking-experiment"
                  style={{ marginTop: 8, color: "var(--ink)" }}
                >
                  {decision?.smallest_unblocking_experiment ||
                    "Run the pre-flight check to compute the smallest unblocking test."}
                </p>
              </div>

              <div style={{ borderTop: "1px solid var(--line)", paddingTop: 14 }}>
                <p className="eyebrow">Automatic Rollback Limits</p>
                <div className="grid g2" style={{ marginTop: 10 }}>
                  <div className="card">
                    <span className="eyebrow">Max Wait Before 1st Word</span>
                    <div className="mono num" style={{ fontSize: 22, fontWeight: 500 }}>
                      {decision?.recommended_guardrails
                        ? `${decision.recommended_guardrails.max_ttft_ms} ms`
                        : "—"}
                    </div>
                  </div>
                  <div className="card">
                    <span className="eyebrow">Max Wait Between Words</span>
                    <div className="mono num" style={{ fontSize: 22, fontWeight: 500 }}>
                      {decision?.recommended_guardrails
                        ? `${decision.recommended_guardrails.max_tpot_ms} ms`
                        : "—"}
                    </div>
                  </div>
                  <div className="card">
                    <span className="eyebrow">Max Error Rate</span>
                    <div className="mono num" style={{ fontSize: 22, fontWeight: 500 }}>
                      {decision?.recommended_guardrails
                        ? `${decision.recommended_guardrails.max_error_rate_pct}%`
                        : "—"}
                    </div>
                  </div>
                  <div className="card">
                    <span className="eyebrow">Max Network Packet Drop</span>
                    <div className="mono num" style={{ fontSize: 22, fontWeight: 500 }}>
                      {decision?.recommended_guardrails
                        ? `${decision.recommended_guardrails.max_rdma_drop_pct}%`
                        : "—"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 5-Check Scorecard Grid */}
          <div className="sheet">
            <p className="eyebrow">6-Layer Pre-Flight Scorecard</p>
            <h2 style={{ fontSize: 24, marginTop: 4 }}>5 Coupled Pass/Fail Checks</h2>
            <div className="grid g3" style={{ marginTop: 18 }} data-testid="preflight-invariants-grid">
              {(decision?.invariants || []).map((inv) => {
                const score = normalizeScore(inv.score_0_to_100);
                const barColor = inv.ok ? "var(--ink)" : "var(--err)";
                return (
                  <article key={inv.name} className="card" data-testid="preflight-invariant-card">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <span className="eyebrow">{inv.name}</span>
                      <span className={inv.ok ? "badge ok" : "badge err"}>
                        {inv.ok ? "PASS" : "FAIL"}
                      </span>
                    </div>

                    <div
                      className="mono num"
                      style={{
                        fontSize: 28,
                        fontWeight: 500,
                        color: barColor,
                        marginTop: 6,
                      }}
                    >
                      {Math.round(score)}
                      <span style={{ fontSize: 14, color: "var(--mute)" }}> / 100</span>
                    </div>

                    <div
                      style={{
                        height: 8,
                        borderRadius: 4,
                        background: "var(--sand)",
                        border: "1px solid var(--line)",
                        overflow: "hidden",
                        margin: "8px 0 10px",
                      }}
                    >
                      <div
                        style={{
                          width: `${score}%`,
                          height: "100%",
                          background: barColor,
                        }}
                      />
                    </div>

                    <p style={{ margin: 0, fontSize: 14, color: "var(--ink)" }}>{inv.summary}</p>
                  </article>
                );
              })}
            </div>
          </div>

          {/* SHA-256 Stamped Provenance Receipt */}
          <div className="sheet">
            <p className="eyebrow">Tamper-Evident Record</p>
            <h3 style={{ marginTop: 6 }}>SHA-256 Stamped Release Receipt</h3>
            <div
              className="mono"
              style={{
                marginTop: 12,
                padding: "12px 14px",
                borderRadius: 6,
                background: "var(--card)",
                border: "1px solid var(--line)",
                fontSize: 14,
                display: "flex",
                flexDirection: "column",
                gap: 6,
                wordBreak: "break-all",
              }}
            >
              <div>
                <span style={{ color: "var(--mute)" }}>Receipt ID: </span>
                <strong data-testid="preflight-receipt-id">{receiptId}</strong>
              </div>
              <div>
                <span style={{ color: "var(--mute)" }}>Digest: </span>
                <span data-testid="preflight-receipt-sha256">{receiptSha}</span>
              </div>
              <div>
                <span style={{ color: "var(--mute)" }}>Ledger Head: </span>
                <span>{formatLedgerHead(response?.ledger_head)}</span>
              </div>
              <div>
                <span style={{ color: "var(--mute)" }}>Proven vs. Simulated: </span>
                <span>
                  {decision?.review_status || "draft_awaiting_meaning_review"} ·
                  hardware_validated: {String(decision?.hardware_validated ?? false)} ·
                  claims_allowed: {String(decision?.claims_allowed ?? false)}
                </span>
              </div>
            </div>
            <p style={{ marginTop: 10, fontSize: 14, color: "var(--mute)" }}>
              Every release check appends to the tamper-evident SHA-256 log. Inspect or verify the
              log on{" "}
              <Link href="/evidence" prefetch={false}>
                Sheet 04 · Evidence &amp; Audit
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
