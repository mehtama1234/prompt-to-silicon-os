"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Accent, TitleBlock } from "@/components/Chrome";
import {
  runMechInterpBench,
  type MechInterpBenchRequest,
  type MechInterpBenchResponse,
  type MechInterpCausalMethod,
} from "@/lib/api";

const HEALTHY_PRESET: MechInterpBenchRequest = {
  layer_count: 32,
  d_model: 4096,
  sae_expansion: 16,
  l0_sparsity: 64,
  steering_strength: 1.0,
  opt_pressure_steps: 0,
  causal_method: "supervised_das",
  dark_matter_fraction: 0.15,
};

const ATTACK_PRESET: MechInterpBenchRequest = {
  layer_count: 32,
  d_model: 4096,
  sae_expansion: 32,
  l0_sparsity: 64,
  steering_strength: 6.0,
  opt_pressure_steps: 150,
  causal_method: "unsupervised_sae",
  dark_matter_fraction: 0.35,
};

const CAUSAL_METHODS: { id: MechInterpCausalMethod; label: string }[] = [
  { id: "supervised_das", label: "Supervised Subspace Search (DAS)" },
  { id: "tpd_weight_decomp", label: "Weight Decomposition (tPD)" },
  { id: "raw_neurons", label: "Individual Raw Neurons" },
  { id: "unsupervised_sae", label: "Unsupervised Feature Dictionary (SAE)" },
];

const SAE_EXPANSIONS = [4, 8, 16, 32, 64] as const;

function toPct(v: number | undefined, fallback: number): number {
  if (typeof v !== "number" || !Number.isFinite(v)) return fallback;
  return v <= 1.001 ? v * 100 : v;
}

function toUnit(v: number | undefined, fallback: number): number {
  if (typeof v !== "number" || !Number.isFinite(v)) return fallback;
  return v > 1.001 ? v / 100 : v;
}

function verdictTone(verdict: string): "ok" | "warn" | "err" {
  const upper = verdict.toUpperCase();
  if (
    upper.includes("PASS") ||
    upper.includes("HEALTHY") ||
    upper.includes("SAFE") ||
    upper.includes("ALIGNED")
  ) {
    return "ok";
  }
  if (upper.includes("WARN") || upper.includes("DRIFT") || upper.includes("CAUTION")) {
    return "warn";
  }
  return "err";
}

function ProbeNullspaceDialSvg({
  rotationDeg,
  frozenAccPct,
  refittedAccPct,
  optSteps,
}: {
  rotationDeg: number;
  frozenAccPct: number;
  refittedAccPct: number;
  optSteps: number;
}) {
  const cx = 148;
  const cy = 152;
  const radius = 92;
  const clampedDeg = Math.max(0, Math.min(180, rotationDeg));
  const rad = (clampedDeg * Math.PI) / 180;

  // Fixed probe axis points straight up (0 deg -> x=cx, y=cy-radius)
  const probeX = cx;
  const probeY = cy - radius;

  // Concept vector rotates clockwise by rotationDeg from vertical
  const vecX = cx + radius * Math.sin(rad);
  const vecY = cy - radius * Math.cos(rad);

  // Arc from 0 deg to clampedDeg
  const arcR = 44;
  const arcEndX = cx + arcR * Math.sin(rad);
  const arcEndY = cy - arcR * Math.cos(rad);
  const largeArc = clampedDeg > 180 ? 1 : 0;

  const isRotated = clampedDeg >= 45;
  const vecColor = isRotated ? "var(--err)" : "var(--rust)";

  // Accuracy bars on the right side
  const barX = 294;
  const barMaxW = 190;
  const frozenW = Math.max(4, Math.min(barMaxW, (frozenAccPct / 100) * barMaxW));
  const refittedW = Math.max(4, Math.min(barMaxW, (refittedAccPct / 100) * barMaxW));

  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "840px" }}><svg
      viewBox="0 0 540 270"
      width="540"
      height="270"
      role="img"
      aria-label={`Signal rotation dial showing ${rotationDeg.toFixed(1)} degrees rotation, fixed detector accuracy ${frozenAccPct.toFixed(1)} percent, and retrained detector accuracy ${refittedAccPct.toFixed(1)} percent`}
      data-testid="probe-rotation-svg"
      style={{ display: "block", width: "100%", height: "auto" }}
    >
      <rect x="1" y="1" width="538" height="268" rx="4" fill="var(--card)" stroke="var(--line)" strokeWidth="1" />

      {/* Title Header */}
      <text x="16" y="24" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="10" letterSpacing="0.8">
        FIG 9.1 · SIGNAL ROTATION AWAY FROM FIXED DETECTOR (STEPS: {optSteps})
      </text>
      <line x1="16" y1="34" x2="524" y2="34" stroke="var(--line)" strokeWidth="1" />

      {/* Dial Circle & Zero-Readout Horizon */}
      <circle cx={cx} cy={cy} r={radius} fill="var(--card)" stroke="var(--line)" strokeWidth="1.25" />
      <circle cx={cx} cy={cy} r={radius * 0.55} fill="none" stroke="var(--line)" strokeWidth="1" strokeDasharray="3 3" />

      {/* 90-deg Zero-Readout Horizon */}
      <line x1={cx - radius - 14} y1={cy} x2={cx + radius + 16} y2={cy} stroke="var(--line-strong)" strokeWidth="1" strokeDasharray="4 4" />
      <text x={cx + radius + 6} y={cy - 6} fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="9">
        90° ZERO
      </text>

      {/* Fixed Dark-Espresso Detector Axis (0 deg) */}
      <line x1={cx} y1={cy} x2={probeX} y2={probeY} stroke="var(--ink)" strokeWidth="2.5" />
      <circle cx={probeX} cy={probeY} r="4" fill="var(--ink)" />
      <text x={cx - 48} y={cy - radius - 8} fill="var(--ink)" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="500">
        0° DETECTOR AXIS
      </text>

      {/* Rotation Arc */}
      {clampedDeg > 1 && (
        <path
          d={`M ${cx} ${cy - arcR} A ${arcR} ${arcR} 0 ${largeArc} 1 ${arcEndX.toFixed(1)} ${arcEndY.toFixed(1)}`}
          fill="none"
          stroke={vecColor}
          strokeWidth="2"
        />
      )}

      {/* Rotating Rust Signal Vector */}
      <line x1={cx} y1={cy} x2={vecX} y2={vecY} stroke={vecColor} strokeWidth="2.75" />
      <circle cx={vecX} cy={vecY} r="4.5" fill={vecColor} />
      <circle cx={cx} cy={cy} r="4" fill="var(--espresso)" />

      {/* Angle Callout Pill */}
      <rect x={cx - 46} y={cy + 36} width="92" height="24" rx="3" fill="var(--espresso)" />
      <text
        x={cx}
        y={cy + 52}
        textAnchor="middle"
        fill="var(--peach)"
        fontFamily="JetBrains Mono, monospace"
        fontSize="11"
        fontWeight="500"
      >
        θ = {rotationDeg.toFixed(2)}°
      </text>

      {/* Vertical Divider */}
      <line x1="274" y1="48" x2="274" y2="252" stroke="var(--line)" strokeWidth="1" />

      {/* Right Panel: Fixed vs Retrained Detector Accuracy */}
      <text x={barX} y="68" fill="var(--ink)" fontFamily="Source Serif 4, Georgia, serif" fontSize="15">
        Fixed Detector Blind Spot
      </text>
      <text x={barX} y="85" fill="var(--mute)" fontFamily="Inter Tight, sans-serif" fontSize="11">
        Training turns the hidden signal 90° so the fixed detector reads zero.
      </text>

      {/* Fixed Detector Bar */}
      <text x={barX} y="116" fill="var(--ink)" fontFamily="JetBrains Mono, monospace" fontSize="10.5">
        FIXED DETECTOR ACCURACY
      </text>
      <rect x={barX} y="124" width={barMaxW} height="22" rx="3" fill="var(--sand)" stroke="var(--line)" strokeWidth="1" />
      <rect
        x={barX}
        y="124"
        width={frozenW}
        height="22"
        rx="3"
        fill={frozenAccPct < 65 ? "var(--err)" : "var(--ink)"}
      />
      <text
        x={barX + barMaxW + 8}
        y="139"
        fill={frozenAccPct < 65 ? "var(--err)" : "var(--ink)"}
        fontFamily="JetBrains Mono, monospace"
        fontSize="11.5"
        fontWeight="500"
      >
        {frozenAccPct.toFixed(1)}%
      </text>

      {/* Retrained Detector Bar */}
      <text x={barX} y="174" fill="var(--ink)" fontFamily="JetBrains Mono, monospace" fontSize="10.5">
        RETRAINED DETECTOR ACCURACY
      </text>
      <rect x={barX} y="182" width={barMaxW} height="22" rx="3" fill="var(--sand)" stroke="var(--line)" strokeWidth="1" />
      <rect x={barX} y="182" width={refittedW} height="22" rx="3" fill="var(--espresso)" />
      <text
        x={barX + barMaxW + 8}
        y="197"
        fill="var(--ink)"
        fontFamily="JetBrains Mono, monospace"
        fontSize="11.5"
        fontWeight="500"
      >
        {refittedAccPct.toFixed(1)}%
      </text>

      {/* 50% Chance Line */}
      <line x1={barX + barMaxW * 0.5} y1="120" x2={barX + barMaxW * 0.5} y2="212" stroke="var(--rust)" strokeWidth="1" strokeDasharray="3 3" />
      <text x={barX + barMaxW * 0.5 - 30} y="226" fill="var(--rust)" fontFamily="JetBrains Mono, monospace" fontSize="9.5">
        50% RANDOM
      </text>

      {/* Delta Summary */}
      <text x={barX} y="250" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="10">
        BLIND-SPOT GAP: {Math.max(0, refittedAccPct - frozenAccPct).toFixed(1)} pp
      </text>
    </svg></div>
  );
}

function MibTrack2BarSvg({
  comparison,
  activeMethod,
  activeIia,
}: {
  comparison: {
    supervised_das: number;
    tpd_weight_decomp: number;
    raw_neurons: number;
    unsupervised_sae: number;
  };
  activeMethod: MechInterpCausalMethod;
  activeIia: number;
}) {
  const rows: { id: MechInterpCausalMethod; label: string; score: number }[] = [
    { id: "supervised_das", label: "Supervised Subspace", score: toUnit(comparison.supervised_das, 1.0) },
    { id: "tpd_weight_decomp", label: "Weight Decomp", score: toUnit(comparison.tpd_weight_decomp, 0.96) },
    { id: "raw_neurons", label: "Raw Neurons", score: toUnit(comparison.raw_neurons, 0.635) },
    { id: "unsupervised_sae", label: "Sparse Dictionary", score: toUnit(comparison.unsupervised_sae, 0.565) },
  ];

  const labelX = 16;
  const barX = 168;
  const barMaxW = 280;

  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "796px" }}><svg
      viewBox="0 0 540 270"
      width="540"
      height="270"
      role="img"
      aria-label="Causal swap accuracy bar chart comparing Supervised Subspace, Weight Decomp, Raw Neurons, and Sparse Dictionary"
      data-testid="mib-bar-svg"
      style={{ display: "block", width: "100%", height: "auto" }}
    >
      <rect x="1" y="1" width="538" height="268" rx="4" fill="var(--card)" stroke="var(--line)" strokeWidth="1" />

      <text x="16" y="24" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="10" letterSpacing="0.8">
        FIG 9.2 · CAUSAL SWAP ACCURACY BY METHOD (0.00 TO 1.00)
      </text>
      <line x1="16" y1="34" x2="524" y2="34" stroke="var(--line)" strokeWidth="1" />

      {/* Grid ticks */}
      {[0, 0.25, 0.5, 0.75, 1.0].map((tick) => {
        const x = barX + tick * barMaxW;
        return (
          <g key={tick}>
            <line x1={x} y1="48" x2={x} y2="220" stroke="var(--sand)" strokeWidth="1" />
            <text
              x={x}
              y="236"
              textAnchor="middle"
              fill="var(--mute)"
              fontFamily="JetBrains Mono, monospace"
              fontSize="9.5"
            >
              {tick.toFixed(2)}
            </text>
          </g>
        );
      })}

      {rows.map((row, idx) => {
        const y = 58 + idx * 40;
        const isActive = row.id === activeMethod;
        const w = Math.max(6, Math.min(barMaxW, row.score * barMaxW));
        const fill = isActive ? "var(--rust)" : row.score >= 0.9 ? "var(--ink)" : "var(--espresso)";

        return (
          <g key={row.id}>
            <text
              x={labelX}
              y={y + 17}
              fill={isActive ? "var(--rust)" : "var(--ink)"}
              fontFamily="JetBrains Mono, monospace"
              fontSize="11"
              fontWeight={isActive ? "500" : "400"}
            >
              {row.label}
            </text>
            <rect x={barX} y={y} width={barMaxW} height="24" rx="3" fill="var(--card)" stroke="var(--line)" strokeWidth="1" />
            <rect x={barX} y={y} width={w} height="24" rx="3" fill={fill} />
            <text
              x={barX + barMaxW + 10}
              y={y + 16}
              fill={isActive ? "var(--rust)" : "var(--ink)"}
              fontFamily="JetBrains Mono, monospace"
              fontSize="11.5"
              fontWeight="500"
            >
              {row.score.toFixed(3)}
            </text>
            {isActive && (
              <text
                x={barX + barMaxW + 52}
                y={y + 16}
                fill="var(--rust)"
                fontFamily="JetBrains Mono, monospace"
                fontSize="9.5"
              >
                ◀ ACTIVE
              </text>
            )}
          </g>
        );
      })}

      <text x="16" y="256" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="10">
        SELECTED SWAP ACCURACY: {toUnit(activeIia, 1.0).toFixed(3)} · SUPERVISED SUBSPACES BEAT UNSUPERVISED DICTIONARIES
      </text>
    </svg></div>
  );
}

function AttributionFaithfulnessSvg({
  faithfulness,
  reconstructedVarPct,
  darkMatterPct,
  saeVramGb,
  collateralDrift,
}: {
  faithfulness: number;
  reconstructedVarPct: number;
  darkMatterPct: number;
  saeVramGb: number;
  collateralDrift: number;
}) {
  const faithPct = toPct(faithfulness, 78);
  const reconPct = Math.max(0, Math.min(100, reconstructedVarPct));
  const darkPct = Math.max(0, Math.min(100, darkMatterPct));
  const driftPct = Math.max(0, Math.min(100, toPct(collateralDrift, 12)));

  const barX = 16;
  const barW = 508;
  const reconW = (reconPct / 100) * barW;
  const darkW = Math.min(barW - reconW, (darkPct / 100) * barW);
  const faithW = (Math.max(0, Math.min(100, faithPct)) / 100) * barW;

  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "796px" }}><svg
      viewBox="0 0 540 210"
      width="540"
      height="210"
      role="img"
      aria-label={`Explanation faithfulness ${faithPct.toFixed(1)} percent versus unmodeled signal bypass ${darkPct.toFixed(1)} percent, dictionary chip memory ${saeVramGb.toFixed(2)} GB, and side-effect drift ${collateralDrift.toFixed(3)}`}
      data-testid="attribution-faithfulness-svg"
      style={{ display: "block", width: "100%", height: "auto" }}
    >
      <rect x="1" y="1" width="538" height="208" rx="4" fill="var(--card)" stroke="var(--line)" strokeWidth="1" />

      <text x="16" y="24" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="10" letterSpacing="0.8">
        FIG 9.3 · EXPLAINED SIGNAL VS UNMODELED BYPASS &amp; STEERING SIDE-EFFECTS
      </text>
      <line x1="16" y1="34" x2="524" y2="34" stroke="var(--line)" strokeWidth="1" />

      {/* Bar 1: Explained Signal vs Unmodeled Bypass */}
      <text x="16" y="56" fill="var(--ink)" fontFamily="JetBrains Mono, monospace" fontSize="10.5">
        HIDDEN SIGNAL SPLIT · EXPLAINED {reconPct.toFixed(1)}% vs UNMODELED BYPASS {darkPct.toFixed(1)}%
      </text>
      <rect x={barX} y="64" width={barW} height="22" rx="3" fill="var(--sand)" stroke="var(--line)" strokeWidth="1" />
      <rect x={barX} y="64" width={Math.max(4, reconW)} height="22" rx="3" fill="var(--espresso)" />
      <rect x={barX + reconW} y="64" width={Math.max(4, darkW)} height="22" rx="2" fill="var(--rust)" />

      {/* Bar 2: Explanation Faithfulness */}
      <text x="16" y="112" fill="var(--ink)" fontFamily="JetBrains Mono, monospace" fontSize="10.5">
        EXPLANATION FAITHFULNESS: {faithPct.toFixed(1)}%
      </text>
      <rect x={barX} y="120" width={barW} height="20" rx="3" fill="var(--sand)" stroke="var(--line)" strokeWidth="1" />
      <rect
        x={barX}
        y="120"
        width={Math.max(4, faithW)}
        height="20"
        rx="3"
        fill={faithPct >= 75 ? "var(--ink)" : faithPct >= 55 ? "var(--mute)" : "var(--err)"}
      />

      {/* Footer Telemetry Strip */}
      <rect x="16" y="156" width="160" height="36" rx="3" fill="var(--card)" stroke="var(--line)" strokeWidth="1" />
      <text x="26" y="170" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="9.5">
        DICTIONARY CHIP MEMORY
      </text>
      <text x="26" y="185" fill="var(--ink)" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="500">
        {saeVramGb.toFixed(2)} GB
      </text>

      <rect x="190" y="156" width="160" height="36" rx="3" fill="var(--card)" stroke="var(--line)" strokeWidth="1" />
      <text x="200" y="170" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="9.5">
        SIDE-EFFECT DRIFT
      </text>
      <text
        x="200"
        y="185"
        fill={driftPct >= 30 ? "var(--err)" : "var(--ink)"}
        fontFamily="JetBrains Mono, monospace"
        fontSize="12"
        fontWeight="500"
      >
        {collateralDrift.toFixed(3)}
      </text>

      <rect x="364" y="156" width="160" height="36" rx="3" fill="var(--card)" stroke="var(--line)" strokeWidth="1" />
      <text x="374" y="170" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="9.5">
        UNMODELED BYPASS
      </text>
      <text
        x="374"
        y="185"
        fill={darkPct >= 25 ? "var(--rust)" : "var(--ink)"}
        fontFamily="JetBrains Mono, monospace"
        fontSize="12"
        fontWeight="500"
      >
        {darkPct.toFixed(1)}%
      </text>
    </svg></div>
  );
}

export default function Sheet09MechInterpPage() {
  const [params, setParams] = useState<MechInterpBenchRequest>(HEALTHY_PRESET);
  const [resp, setResp] = useState<MechInterpBenchResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const execute = useCallback(async (req: MechInterpBenchRequest) => {
    setLoading(true);
    setError(null);
    try {
      const data = await runMechInterpBench(req);
      setResp(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run Mech Interp simulation.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-run on mount
  useEffect(() => {
    void execute(HEALTHY_PRESET);
  }, [execute]);

  const applyPreset = (preset: MechInterpBenchRequest) => {
    setParams(preset);
    void execute(preset);
  };

  const result = resp?.result;
  const receipt = resp?.receipt;
  const receiptId = String(receipt?.receipt_id || "—");
  const receiptSha = String(
    receipt?.sha256 || receipt?.payload_sha256 || receipt?.entry_hash || "—"
  );
  const verdict = result?.safety_monitor_verdict || "PENDING";
  const tone = result ? verdictTone(verdict) : "warn";

  const mibComparison = result?.mib_comparison || {
    supervised_das: 1.0,
    tpd_weight_decomp: 0.96,
    raw_neurons: 0.635,
    unsupervised_sae: 0.565,
  };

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
              <p className="eyebrow">Sheet 09 / 11 · Inside-the-Model Safety Check</p>
              <h1 style={{ marginTop: 8 }}>
                <Accent text="Test *internal safety detectors* before training turns signals out of sight." />
              </h1>
              <p className="lead">
                A fixed linear detector only reads signals aligned with its measurement direction.
                Training pressure can turn a hidden signal 90 degrees so the fixed detector
                multiplies it to zero, while unmodeled signal bypasses sparse dictionaries. Test
                all three math limits and seal each run with a SHA-256 receipt.
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 18 }}>
                <Link href="/sota?plane=mech_interp" className="cta ghost" prefetch={false}>
                  48 Model-Safety Research Topics
                </Link>
                <Link href="/evidence" className="cta ghost" prefetch={false}>
                  12 Model-Safety Labs &amp; Audit Log
                </Link>
              </div>
            </div>

            <TitleBlock
              sheet="SHEET 09 / 11"
              title="Inside-the-Model Safety"
              rev="REV 8.0"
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

          {/* Interactive Control Deck */}
          <div className="sheet" data-testid="mech-interp-controls">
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
                <p className="eyebrow">Safety Test Controls</p>
                <h2 style={{ fontSize: 24, marginTop: 4 }}>
                  Feature Dictionary, Causal Localization &amp; Signal Rotation Test
                </h2>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                <button
                  type="button"
                  className="cta ghost"
                  disabled={loading}
                  data-testid="preset-healthy-monitor"
                  onClick={() => applyPreset(HEALTHY_PRESET)}
                >
                  Healthy Detector (0 steps, 1× push)
                </button>
                <button
                  type="button"
                  className="cta rust"
                  disabled={loading}
                  data-testid="preset-probe-attack"
                  onClick={() => applyPreset(ATTACK_PRESET)}
                >
                  Training Pressure Test (150 steps, 92.4° turn)
                </button>
              </div>
            </div>

            <div className="grid g3" style={{ marginTop: 18 }}>
              {/* Control 1: Feature Dictionary Size */}
              <div>
                <label className="eyebrow" style={{ display: "block", marginBottom: 8 }}>
                  Feature Dictionary Size: <span className="num">{params.sae_expansion}×</span>
                </label>
                <div className="seg" role="group" aria-label="Feature dictionary expansion factor">
                  {SAE_EXPANSIONS.map((exp) => (
                    <button
                      key={exp}
                      type="button"
                      aria-pressed={params.sae_expansion === exp}
                      onClick={() => setParams((p) => ({ ...p, sae_expansion: exp }))}
                    >
                      {exp}×
                    </button>
                  ))}
                </div>
                <p style={{ margin: "6px 0 0", fontSize: 14, color: "var(--mute)" }}>
                  Total dictionary features: {(params.d_model * params.sae_expansion).toLocaleString()} (hidden width={params.d_model})
                </p>
              </div>

              {/* Control 2: Causal Method */}
              <div>
                <label
                  htmlFor="mech-causal-method"
                  className="eyebrow"
                  style={{ display: "block", marginBottom: 8 }}
                >
                  Causal Localization Method
                </label>
                <select
                  id="mech-causal-method"
                  value={params.causal_method}
                  data-testid="mech-causal-method"
                  onChange={(e) =>
                    setParams((p) => ({
                      ...p,
                      causal_method: e.target.value as MechInterpCausalMethod,
                    }))
                  }
                >
                  {CAUSAL_METHODS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <p style={{ margin: "6px 0 0", fontSize: 14, color: "var(--mute)" }}>
                  Scored by how accurately swapping hidden states changes the model output.
                </p>
              </div>

              {/* Control 3: Steering Strength */}
              <div>
                <label
                  htmlFor="mech-steering"
                  className="eyebrow"
                  style={{ display: "block", marginBottom: 8 }}
                >
                  Steering Push Strength: <span className="num">{params.steering_strength.toFixed(1)}×</span>
                </label>
                <input
                  id="mech-steering"
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={params.steering_strength}
                  onChange={(e) =>
                    setParams((p) => ({ ...p, steering_strength: Number(e.target.value) }))
                  }
                />
                <p style={{ margin: "6px 0 0", fontSize: 14, color: "var(--mute)" }}>
                  Stronger steering pushes cause larger unintended changes on normal tasks.
                </p>
              </div>

              {/* Control 4: Training Pressure Steps */}
              <div>
                <label
                  htmlFor="mech-opt-steps"
                  className="eyebrow"
                  style={{ display: "block", marginBottom: 8 }}
                >
                  Training Pressure Steps: <span className="num">{params.opt_pressure_steps}</span>
                </label>
                <input
                  id="mech-opt-steps"
                  type="range"
                  min={0}
                  max={150}
                  step={5}
                  value={params.opt_pressure_steps}
                  onChange={(e) =>
                    setParams((p) => ({ ...p, opt_pressure_steps: Number(e.target.value) }))
                  }
                />
                <p style={{ margin: "6px 0 0", fontSize: 14, color: "var(--mute)" }}>
                  Training steps that penalize a fixed detector turn the hidden signal away from it.
                </p>
              </div>

              {/* Control 5: Unmodeled Signal Bypass % */}
              <div>
                <label
                  htmlFor="mech-dark-matter"
                  className="eyebrow"
                  style={{ display: "block", marginBottom: 8 }}
                >
                  Unmodeled Signal Bypass: <span className="num">{Math.round(params.dark_matter_fraction * 100)}%</span>
                </label>
                <input
                  id="mech-dark-matter"
                  type="range"
                  min={0.05}
                  max={0.6}
                  step={0.05}
                  value={params.dark_matter_fraction}
                  onChange={(e) =>
                    setParams((p) => ({ ...p, dark_matter_fraction: Number(e.target.value) }))
                  }
                />
                <p style={{ margin: "6px 0 0", fontSize: 14, color: "var(--mute)" }}>
                  Share of the hidden state that the sparse dictionary fails to reconstruct.
                </p>
              </div>

              {/* Run Button */}
              <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 8 }}>
                <button
                  type="button"
                  className="cta"
                  disabled={loading}
                  data-testid="run-mech-interp-btn"
                  onClick={() => void execute(params)}
                >
                  {loading ? "Running Safety Check…" : "Run Safety Check & Stamp Receipt"}
                </button>
                <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                  Layers: {params.layer_count} · Active features/token: {params.l0_sparsity} · CPU Equations
                </span>
              </div>
            </div>
          </div>

          {/* Verdict + Key Metrics Band */}
          <div className="sheet">
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                paddingBottom: 14,
                borderBottom: "1px solid var(--line)",
              }}
            >
              <div>
                <p className="eyebrow">Safety Check Result</p>
                <h2 style={{ fontSize: 24, marginTop: 4 }}>Verdict &amp; Key Numbers</h2>
              </div>
              <span className={`badge ${tone}`} data-testid="mech-interp-verdict">
                {verdict}
              </span>
            </div>

            <div className="grid g3" style={{ marginTop: 16 }}>
              <div className="card">
                <span className="eyebrow">Signal Rotation Angle</span>
                <div className="mono num" style={{ fontSize: 28, fontWeight: 500, color: "var(--ink)" }}>
                  {result ? `${result.probe_rotation_deg.toFixed(2)}°` : "—"}
                </div>
                <p style={{ fontSize: 14, color: "var(--mute)", margin: 0 }}>
                  Fixed detector: {result ? `${toPct(result.frozen_probe_bal_acc, 98.5).toFixed(1)}%` : "—"} ·
                  Retrained: {result ? `${toPct(result.refitted_probe_bal_acc, 98.5).toFixed(1)}%` : "—"}
                </p>
              </div>

              <div className="card">
                <span className="eyebrow">Causal Swap Accuracy</span>
                <div className="mono num" style={{ fontSize: 28, fontWeight: 500, color: "var(--ink)" }}>
                  {result ? toUnit(result.mib_track2_iia, 1.0).toFixed(3) : "—"}
                </div>
                <p style={{ fontSize: 14, color: "var(--mute)", margin: 0 }}>
                  Method: {CAUSAL_METHODS.find((m) => m.id === params.causal_method)?.label}
                </p>
              </div>

              <div className="card">
                <span className="eyebrow">Dictionary Memory &amp; Speed Cost</span>
                <div className="mono num" style={{ fontSize: 28, fontWeight: 500, color: "var(--ink)" }}>
                  {result ? `${result.sae_vram_gb.toFixed(2)} GB` : "—"}
                </div>
                <p style={{ fontSize: 14, color: "var(--mute)", margin: 0 }}>
                  Extra wait: {result ? `+${result.sae_inference_overhead_ms.toFixed(2)} ms` : "—"} ·
                  Features: {result ? result.sae_dict_size.toLocaleString() : "—"}
                </p>
              </div>
            </div>
          </div>

          {/* 3 Crisp Inline Vector SVGs */}
          <div className="grid g2">
            <div className="sheet" style={{ padding: 16 }}>
              <ProbeNullspaceDialSvg
                rotationDeg={result?.probe_rotation_deg ?? 0}
                frozenAccPct={toPct(result?.frozen_probe_bal_acc, 98.5)}
                refittedAccPct={toPct(result?.refitted_probe_bal_acc, 98.5)}
                optSteps={params.opt_pressure_steps}
              />
            </div>

            <div className="sheet" style={{ padding: 16 }}>
              <MibTrack2BarSvg
                comparison={mibComparison}
                activeMethod={params.causal_method}
                activeIia={result?.mib_track2_iia ?? mibComparison[params.causal_method]}
              />
            </div>
          </div>

          <div className="sheet" style={{ padding: 16 }}>
            <AttributionFaithfulnessSvg
              faithfulness={result?.attribution_graph_faithfulness ?? 0.82}
              reconstructedVarPct={result?.reconstructed_variance_pct ?? 85}
              darkMatterPct={result?.dark_matter_bypass_pct ?? params.dark_matter_fraction * 100}
              saeVramGb={result?.sae_vram_gb ?? 1.2}
              collateralDrift={result?.collateral_drift_score ?? 0.08}
            />
          </div>

          {/* Recommended Action, Disproof Condition & SHA-256 Receipt */}
          <div className="grid g2">
            <div className="sheet">
              <p className="eyebrow">Engineering Action &amp; Disproof Test</p>
              <h3 style={{ marginTop: 6 }}>Recommended Action</h3>
              <p style={{ marginTop: 8, color: "var(--ink)" }}>
                {result?.recommended_action || "Run the safety check to generate a concrete engineering action."}
              </p>
              <div style={{ borderTop: "1px solid var(--line)", marginTop: 14, paddingTop: 12 }}>
                <span className="eyebrow" style={{ color: "var(--rust)" }}>
                  What Would Prove This Wrong
                </span>
                <p style={{ marginTop: 6, fontSize: 14, color: "var(--ink)" }}>
                  {result?.disproof_condition ||
                    "If a fixed linear detector stays above 90% accuracy after 150 steps of training pressure without retraining, this signal-rotation model is disproved."}
                </p>
              </div>
            </div>

            <div className="sheet">
              <p className="eyebrow">Tamper-Evident Record</p>
              <h3 style={{ marginTop: 6 }}>SHA-256 Stamped Audit Receipt</h3>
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
                  <strong data-testid="mech-interp-receipt-id">{receiptId}</strong>
                </div>
                <div>
                  <span style={{ color: "var(--mute)" }}>Digest: </span>
                  <span data-testid="mech-interp-receipt-sha256">
                    {receiptSha.startsWith("sha256:") ? receiptSha : `sha256:${receiptSha}`}
                  </span>
                </div>
                <div>
                  <span style={{ color: "var(--mute)" }}>Status: </span>
                  <span>
                    {result?.review_status || "draft_awaiting_meaning_review"} · hardware_validated:{" "}
                    {String(result?.hardware_validated ?? false)} · claims_allowed:{" "}
                    {String(result?.claims_allowed ?? false)}
                  </span>
                </div>
              </div>
              <p style={{ marginTop: 10, fontSize: 14, color: "var(--mute)" }}>
                Every safety check appends to the tamper-evident SHA-256 log. Inspect or export the
                full record on{" "}
                <Link href="/evidence" prefetch={false}>
                  Sheet 04 · Evidence &amp; Audit
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
