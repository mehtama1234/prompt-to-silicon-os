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
  { id: "supervised_das", label: "Supervised DAS" },
  { id: "tpd_weight_decomp", label: "tPD Weight Decomp" },
  { id: "raw_neurons", label: "Raw Neurons" },
  { id: "unsupervised_sae", label: "Unsupervised SAE" },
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
  const vecColor = isRotated ? "#a23026" : "#9b4019";

  // Accuracy bars on the right side
  const barX = 294;
  const barMaxW = 190;
  const frozenW = Math.max(4, Math.min(barMaxW, (frozenAccPct / 100) * barMaxW));
  const refittedW = Math.max(4, Math.min(barMaxW, (refittedAccPct / 100) * barMaxW));

  return (
    <svg
      viewBox="0 0 540 270"
      width="540"
      height="270"
      role="img"
      aria-label={`Probe nullspace rotation dial showing ${rotationDeg.toFixed(1)} degrees rotation, frozen probe accuracy ${frozenAccPct.toFixed(1)} percent, and refitted probe accuracy ${refittedAccPct.toFixed(1)} percent`}
      data-testid="probe-rotation-svg"
      style={{ display: "block", width: "100%", height: "auto" }}
    >
      <rect x="1" y="1" width="538" height="268" rx="4" fill="#fbf8f2" stroke="#dccfba" strokeWidth="1" />

      {/* Title Header */}
      <text x="16" y="24" fill="#5e5045" fontFamily="JetBrains Mono, monospace" fontSize="10" letterSpacing="0.8">
        FIG 9.1 · PROBE NULLSPACE ROTATION DIAL (OPT STEPS: {optSteps})
      </text>
      <line x1="16" y1="34" x2="524" y2="34" stroke="#dccfba" strokeWidth="1" />

      {/* Dial Circle & Nullspace Crosshair */}
      <circle cx={cx} cy={cy} r={radius} fill="#f4ede1" stroke="#dccfba" strokeWidth="1.25" />
      <circle cx={cx} cy={cy} r={radius * 0.55} fill="none" stroke="#dccfba" strokeWidth="1" strokeDasharray="3 3" />

      {/* 90-deg Nullspace Horizon */}
      <line x1={cx - radius - 14} y1={cy} x2={cx + radius + 16} y2={cy} stroke="#726356" strokeWidth="1" strokeDasharray="4 4" />
      <text x={cx + radius + 6} y={cy - 6} fill="#5e5045" fontFamily="JetBrains Mono, monospace" fontSize="9">
        90° NULL
      </text>

      {/* Fixed Dark-Espresso Probe Axis (0 deg) */}
      <line x1={cx} y1={cy} x2={probeX} y2={probeY} stroke="#211a16" strokeWidth="2.5" />
      <circle cx={probeX} cy={probeY} r="4" fill="#211a16" />
      <text x={cx - 42} y={cy - radius - 8} fill="#211a16" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="500">
        0° PROBE AXIS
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

      {/* Rotating Rust Concept Vector */}
      <line x1={cx} y1={cy} x2={vecX} y2={vecY} stroke={vecColor} strokeWidth="2.75" />
      <circle cx={vecX} cy={vecY} r="4.5" fill={vecColor} />
      <circle cx={cx} cy={cy} r="4" fill="#3a2e26" />

      {/* Angle Callout Pill */}
      <rect x={cx - 46} y={cy + 36} width="92" height="24" rx="3" fill="#3a2e26" />
      <text
        x={cx}
        y={cy + 52}
        textAnchor="middle"
        fill="#e3b98f"
        fontFamily="JetBrains Mono, monospace"
        fontSize="11"
        fontWeight="500"
      >
        θ = {rotationDeg.toFixed(2)}°
      </text>

      {/* Vertical Divider */}
      <line x1="274" y1="48" x2="274" y2="252" stroke="#dccfba" strokeWidth="1" />

      {/* Right Panel: Frozen vs Refitted Accuracy */}
      <text x={barX} y="68" fill="#211a16" fontFamily="Fraunces, Georgia, serif" fontSize="15">
        Linear Probe Degradation
      </text>
      <text x={barX} y="85" fill="#5e5045" fontFamily="Inter Tight, sans-serif" fontSize="11.5">
        Optimization pressure rotates the concept into the probe&apos;s nullspace.
      </text>

      {/* Frozen Probe Bar */}
      <text x={barX} y="116" fill="#211a16" fontFamily="JetBrains Mono, monospace" fontSize="10.5">
        FROZEN MONITOR BAL. ACC
      </text>
      <rect x={barX} y="124" width={barMaxW} height="22" rx="3" fill="#ece4d5" stroke="#dccfba" strokeWidth="1" />
      <rect
        x={barX}
        y="124"
        width={frozenW}
        height="22"
        rx="3"
        fill={frozenAccPct < 65 ? "#a23026" : "#266541"}
      />
      <text
        x={barX + barMaxW + 8}
        y="139"
        fill={frozenAccPct < 65 ? "#a23026" : "#266541"}
        fontFamily="JetBrains Mono, monospace"
        fontSize="11.5"
        fontWeight="500"
      >
        {frozenAccPct.toFixed(1)}%
      </text>

      {/* Refitted Probe Bar */}
      <text x={barX} y="174" fill="#211a16" fontFamily="JetBrains Mono, monospace" fontSize="10.5">
        REFITTED PROBE BAL. ACC
      </text>
      <rect x={barX} y="182" width={barMaxW} height="22" rx="3" fill="#ece4d5" stroke="#dccfba" strokeWidth="1" />
      <rect x={barX} y="182" width={refittedW} height="22" rx="3" fill="#3a2e26" />
      <text
        x={barX + barMaxW + 8}
        y="197"
        fill="#211a16"
        fontFamily="JetBrains Mono, monospace"
        fontSize="11.5"
        fontWeight="500"
      >
        {refittedAccPct.toFixed(1)}%
      </text>

      {/* 50% Chance Line */}
      <line x1={barX + barMaxW * 0.5} y1="120" x2={barX + barMaxW * 0.5} y2="212" stroke="#9b4019" strokeWidth="1" strokeDasharray="3 3" />
      <text x={barX + barMaxW * 0.5 - 22} y="226" fill="#9b4019" fontFamily="JetBrains Mono, monospace" fontSize="9.5">
        50% CHANCE
      </text>

      {/* Delta Summary */}
      <text x={barX} y="250" fill="#5e5045" fontFamily="JetBrains Mono, monospace" fontSize="10">
        BLIND-SPOT GAP: {Math.max(0, refittedAccPct - frozenAccPct).toFixed(1)} pp
      </text>
    </svg>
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
    { id: "supervised_das", label: "Supervised DAS", score: toUnit(comparison.supervised_das, 1.0) },
    { id: "tpd_weight_decomp", label: "tPD Weight Decomp", score: toUnit(comparison.tpd_weight_decomp, 0.96) },
    { id: "raw_neurons", label: "Raw Neurons", score: toUnit(comparison.raw_neurons, 0.635) },
    { id: "unsupervised_sae", label: "Unsupervised SAE", score: toUnit(comparison.unsupervised_sae, 0.565) },
  ];

  const labelX = 16;
  const barX = 168;
  const barMaxW = 280;

  return (
    <svg
      viewBox="0 0 540 270"
      width="540"
      height="270"
      role="img"
      aria-label="MIB Track 2 causal variable localization bar chart comparing Supervised DAS, tPD Weight Decomp, Raw Neurons, and Unsupervised SAE"
      data-testid="mib-bar-svg"
      style={{ display: "block", width: "100%", height: "auto" }}
    >
      <rect x="1" y="1" width="538" height="268" rx="4" fill="#fbf8f2" stroke="#dccfba" strokeWidth="1" />

      <text x="16" y="24" fill="#5e5045" fontFamily="JetBrains Mono, monospace" fontSize="10" letterSpacing="0.8">
        FIG 9.2 · MIB TRACK 2 CAUSAL VARIABLE LOCALIZATION (IIA SCORE)
      </text>
      <line x1="16" y1="34" x2="524" y2="34" stroke="#dccfba" strokeWidth="1" />

      {/* Grid ticks */}
      {[0, 0.25, 0.5, 0.75, 1.0].map((tick) => {
        const x = barX + tick * barMaxW;
        return (
          <g key={tick}>
            <line x1={x} y1="48" x2={x} y2="220" stroke="#ece4d5" strokeWidth="1" />
            <text
              x={x}
              y="236"
              textAnchor="middle"
              fill="#5e5045"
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
        const fill = isActive ? "#9b4019" : row.score >= 0.9 ? "#266541" : "#3a2e26";

        return (
          <g key={row.id}>
            <text
              x={labelX}
              y={y + 17}
              fill={isActive ? "#9b4019" : "#211a16"}
              fontFamily="JetBrains Mono, monospace"
              fontSize="11"
              fontWeight={isActive ? "500" : "400"}
            >
              {row.label}
            </text>
            <rect x={barX} y={y} width={barMaxW} height="24" rx="3" fill="#f4ede1" stroke="#dccfba" strokeWidth="1" />
            <rect x={barX} y={y} width={w} height="24" rx="3" fill={fill} />
            <text
              x={barX + barMaxW + 10}
              y={y + 16}
              fill={isActive ? "#9b4019" : "#211a16"}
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
                fill="#9b4019"
                fontFamily="JetBrains Mono, monospace"
                fontSize="9.5"
              >
                ◀ ACTIVE
              </text>
            )}
          </g>
        );
      })}

      <text x="16" y="256" fill="#5e5045" fontFamily="JetBrains Mono, monospace" fontSize="10">
        SELECTED METHOD IIA: {toUnit(activeIia, 1.0).toFixed(3)} · SUPERVISED SUBSPACES BEAT UNSUPERVISED SAES ON CAUSAL LOCALIZATION
      </text>
    </svg>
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
    <svg
      viewBox="0 0 540 210"
      width="540"
      height="210"
      role="img"
      aria-label={`Attribution faithfulness ${faithPct.toFixed(1)} percent versus dark-matter bypass ${darkPct.toFixed(1)} percent, SAE VRAM ${saeVramGb.toFixed(2)} GB, and collateral drift ${collateralDrift.toFixed(3)}`}
      data-testid="attribution-faithfulness-svg"
      style={{ display: "block", width: "100%", height: "auto" }}
    >
      <rect x="1" y="1" width="538" height="208" rx="4" fill="#fbf8f2" stroke="#dccfba" strokeWidth="1" />

      <text x="16" y="24" fill="#5e5045" fontFamily="JetBrains Mono, monospace" fontSize="10" letterSpacing="0.8">
        FIG 9.3 · ATTRIBUTION FAITHFULNESS VS DARK-MATTER BYPASS &amp; STEERING DRIFT
      </text>
      <line x1="16" y1="34" x2="524" y2="34" stroke="#dccfba" strokeWidth="1" />

      {/* Bar 1: Reconstructed Variance vs Dark-Matter Bypass */}
      <text x="16" y="56" fill="#211a16" fontFamily="JetBrains Mono, monospace" fontSize="10.5">
        RESIDUAL STREAM DECOMPOSITION · RECONSTRUCTED {reconPct.toFixed(1)}% vs DARK-MATTER BYPASS {darkPct.toFixed(1)}%
      </text>
      <rect x={barX} y="64" width={barW} height="22" rx="3" fill="#ece4d5" stroke="#dccfba" strokeWidth="1" />
      <rect x={barX} y="64" width={Math.max(4, reconW)} height="22" rx="3" fill="#3a2e26" />
      <rect x={barX + reconW} y="64" width={Math.max(4, darkW)} height="22" rx="2" fill="#9b4019" />

      {/* Bar 2: Attribution Graph Faithfulness */}
      <text x="16" y="112" fill="#211a16" fontFamily="JetBrains Mono, monospace" fontSize="10.5">
        ATTRIBUTION GRAPH FAITHFULNESS: {faithPct.toFixed(1)}%
      </text>
      <rect x={barX} y="120" width={barW} height="20" rx="3" fill="#ece4d5" stroke="#dccfba" strokeWidth="1" />
      <rect
        x={barX}
        y="120"
        width={Math.max(4, faithW)}
        height="20"
        rx="3"
        fill={faithPct >= 75 ? "#266541" : faithPct >= 55 ? "#9a5a14" : "#a23026"}
      />

      {/* Footer Telemetry Strip */}
      <rect x="16" y="156" width="160" height="36" rx="3" fill="#f4ede1" stroke="#dccfba" strokeWidth="1" />
      <text x="26" y="170" fill="#5e5045" fontFamily="JetBrains Mono, monospace" fontSize="9.5">
        SAE VRAM FOOTPRINT
      </text>
      <text x="26" y="185" fill="#211a16" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="500">
        {saeVramGb.toFixed(2)} GB
      </text>

      <rect x="190" y="156" width="160" height="36" rx="3" fill="#f4ede1" stroke="#dccfba" strokeWidth="1" />
      <text x="200" y="170" fill="#5e5045" fontFamily="JetBrains Mono, monospace" fontSize="9.5">
        COLLATERAL DRIFT
      </text>
      <text
        x="200"
        y="185"
        fill={driftPct >= 30 ? "#a23026" : "#211a16"}
        fontFamily="JetBrains Mono, monospace"
        fontSize="12"
        fontWeight="500"
      >
        {collateralDrift.toFixed(3)}
      </text>

      <rect x="364" y="156" width="160" height="36" rx="3" fill="#f4ede1" stroke="#dccfba" strokeWidth="1" />
      <text x="374" y="170" fill="#5e5045" fontFamily="JetBrains Mono, monospace" fontSize="9.5">
        DARK-MATTER BYPASS
      </text>
      <text
        x="374"
        y="185"
        fill={darkPct >= 25 ? "#9b4019" : "#266541"}
        fontFamily="JetBrains Mono, monospace"
        fontSize="12"
        fontWeight="500"
      >
        {darkPct.toFixed(1)}%
      </text>
    </svg>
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
      {/* Coffee-Cream-Espresso Sense-to-Silicon Dark-Ink Hero */}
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
              <p className="eyebrow">Sheet 09 / 09 · Mechanistic Interpretability &amp; Safety Monitor Studio</p>
              <h1 style={{ marginTop: 8 }}>
                <Accent text="Inspect the *causal circuits* before optimization hides them." />
              </h1>
              <p className="lead">
                Sparse Autoencoders (SAEs), Distributed Alignment Search (DAS), and linear safety
                probes face hard mathematical limits: dark-matter reconstruction error, steering
                collateral drift, and optimization pressure rotating concepts into a frozen
                probe&apos;s nullspace. Stress-test all three limits and stamp a SHA-256 receipt.
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 18 }}>
                <Link href="/sota?plane=mech_interp" className="cta ghost" prefetch={false}>
                  48 Mech-Interp SOTA Subtopics
                </Link>
                <Link href="/evidence" className="cta ghost" prefetch={false}>
                  12 Mech-Interp Labs &amp; Ledger
                </Link>
              </div>
            </div>

            <TitleBlock
              sheet="SHEET 09 / 09"
              title="Causal Microscope"
              rev="REV 8.0"
              date="2026-12"
              status="ZERO-GPU SIM"
              dark
            />
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap" style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          {error && (
            <div className="notice" style={{ borderColor: "#a23026", color: "#a23026" }}>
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
                borderBottom: "1px solid #dccfba",
              }}
            >
              <div>
                <p className="eyebrow">Interactive Control Deck</p>
                <h2 style={{ fontSize: 24, marginTop: 4 }}>
                  SAE Dictionary, Causal Localization &amp; Probe Nullspace Attack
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
                  Healthy Monitor (0 steps, 1× steer)
                </button>
                <button
                  type="button"
                  className="cta rust"
                  disabled={loading}
                  data-testid="preset-probe-attack"
                  onClick={() => applyPreset(ATTACK_PRESET)}
                >
                  Optimization Pressure Attack (150 steps, 92.4° rotation)
                </button>
              </div>
            </div>

            <div className="grid g3" style={{ marginTop: 18 }}>
              {/* Control 1: SAE Expansion */}
              <div>
                <label className="eyebrow" style={{ display: "block", marginBottom: 8 }}>
                  SAE Expansion: <span className="num">{params.sae_expansion}×</span>
                </label>
                <div className="seg" role="group" aria-label="SAE expansion factor">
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
                <p style={{ margin: "6px 0 0", fontSize: 12, color: "#5e5045" }}>
                  Dict size: {(params.d_model * params.sae_expansion).toLocaleString()} latents (d_model={params.d_model})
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
                <p style={{ margin: "6px 0 0", fontSize: 12, color: "#5e5045" }}>
                  Benchmarked on MIB Track 2 Interchange Intervention Accuracy (IIA).
                </p>
              </div>

              {/* Control 3: Steering Strength */}
              <div>
                <label
                  htmlFor="mech-steering"
                  className="eyebrow"
                  style={{ display: "block", marginBottom: 8 }}
                >
                  Steering Strength: <span className="num">{params.steering_strength.toFixed(1)}×</span>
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
                <p style={{ margin: "6px 0 0", fontSize: 12, color: "#5e5045" }}>
                  Higher steering amplification increases off-target collateral capability drift.
                </p>
              </div>

              {/* Control 4: Optimization Pressure Steps */}
              <div>
                <label
                  htmlFor="mech-opt-steps"
                  className="eyebrow"
                  style={{ display: "block", marginBottom: 8 }}
                >
                  Optimization Pressure Steps: <span className="num">{params.opt_pressure_steps}</span>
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
                <p style={{ margin: "6px 0 0", fontSize: 12, color: "#5e5045" }}>
                  RL/gradient steps penalizing a frozen probe trigger nullspace rotation.
                </p>
              </div>

              {/* Control 5: Dark-Matter Bypass % */}
              <div>
                <label
                  htmlFor="mech-dark-matter"
                  className="eyebrow"
                  style={{ display: "block", marginBottom: 8 }}
                >
                  Dark-Matter Bypass: <span className="num">{Math.round(params.dark_matter_fraction * 100)}%</span>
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
                <p style={{ margin: "6px 0 0", fontSize: 12, color: "#5e5045" }}>
                  Unreconstructed residual variance bypassing the sparse dictionary.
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
                  {loading ? "Running Causal Microscope…" : "Run Microscope & Stamp Receipt"}
                </button>
                <span className="mono" style={{ fontSize: 11, color: "#5e5045" }}>
                  Layers: {params.layer_count} · L0: {params.l0_sparsity} · Deterministic Zero-GPU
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
                borderBottom: "1px solid #dccfba",
              }}
            >
              <div>
                <p className="eyebrow">Safety Monitor Assessment</p>
                <h2 style={{ fontSize: 24, marginTop: 4 }}>Verdict &amp; Telemetry Readout</h2>
              </div>
              <span className={`badge ${tone}`} data-testid="mech-interp-verdict">
                {verdict}
              </span>
            </div>

            <div className="grid g3" style={{ marginTop: 16 }}>
              <div className="card">
                <span className="eyebrow">Probe Rotation Angle</span>
                <div className="mono num" style={{ fontSize: 28, fontWeight: 500, color: "#211a16" }}>
                  {result ? `${result.probe_rotation_deg.toFixed(2)}°` : "—"}
                </div>
                <p style={{ fontSize: 13, color: "#5e5045", margin: 0 }}>
                  Frozen: {result ? `${toPct(result.frozen_probe_bal_acc, 98.5).toFixed(1)}%` : "—"} ·
                  Refitted: {result ? `${toPct(result.refitted_probe_bal_acc, 98.5).toFixed(1)}%` : "—"}
                </p>
              </div>

              <div className="card">
                <span className="eyebrow">MIB Track 2 IIA</span>
                <div className="mono num" style={{ fontSize: 28, fontWeight: 500, color: "#211a16" }}>
                  {result ? toUnit(result.mib_track2_iia, 1.0).toFixed(3) : "—"}
                </div>
                <p style={{ fontSize: 13, color: "#5e5045", margin: 0 }}>
                  Method: {CAUSAL_METHODS.find((m) => m.id === params.causal_method)?.label}
                </p>
              </div>

              <div className="card">
                <span className="eyebrow">SAE Compute &amp; VRAM Tax</span>
                <div className="mono num" style={{ fontSize: 28, fontWeight: 500, color: "#211a16" }}>
                  {result ? `${result.sae_vram_gb.toFixed(2)} GB` : "—"}
                </div>
                <p style={{ fontSize: 13, color: "#5e5045", margin: 0 }}>
                  Overhead: {result ? `+${result.sae_inference_overhead_ms.toFixed(2)} ms` : "—"} ·
                  Dict: {result ? result.sae_dict_size.toLocaleString() : "—"}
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
              <p className="eyebrow">Engineering Action &amp; Falsifiability</p>
              <h3 style={{ marginTop: 6 }}>Recommended Action</h3>
              <p style={{ marginTop: 8, color: "#211a16" }}>
                {result?.recommended_action || "Run the microscope to generate a causal recommendation."}
              </p>
              <div style={{ borderTop: "1px solid #dccfba", marginTop: 14, paddingTop: 12 }}>
                <span className="eyebrow" style={{ color: "#9b4019" }}>
                  Disproof Condition
                </span>
                <p style={{ marginTop: 6, fontSize: 14, color: "#211a16" }}>
                  {result?.disproof_condition ||
                    "If frozen linear probes retain >90% balanced accuracy under 150 steps of adversarial optimization pressure without refitting, this nullspace rotation model is falsified."}
                </p>
              </div>
            </div>

            <div className="sheet">
              <p className="eyebrow">Cryptographic Provenance</p>
              <h3 style={{ marginTop: 6 }}>SHA-256 Stamped Audit Receipt</h3>
              <div
                className="mono"
                style={{
                  marginTop: 12,
                  padding: "12px 14px",
                  borderRadius: 6,
                  background: "#f4ede1",
                  border: "1px solid #dccfba",
                  fontSize: 12,
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  wordBreak: "break-all",
                }}
              >
                <div>
                  <span style={{ color: "#5e5045" }}>Receipt ID: </span>
                  <strong data-testid="mech-interp-receipt-id">{receiptId}</strong>
                </div>
                <div>
                  <span style={{ color: "#5e5045" }}>Digest: </span>
                  <span data-testid="mech-interp-receipt-sha256">
                    {receiptSha.startsWith("sha256:") ? receiptSha : `sha256:${receiptSha}`}
                  </span>
                </div>
                <div>
                  <span style={{ color: "#5e5045" }}>Status: </span>
                  <span>
                    {result?.review_status || "draft_awaiting_meaning_review"} · hardware_validated:{" "}
                    {String(result?.hardware_validated ?? false)} · claims_allowed:{" "}
                    {String(result?.claims_allowed ?? false)}
                  </span>
                </div>
              </div>
              <p style={{ marginTop: 10, fontSize: 13, color: "#5e5045" }}>
                Every microscope run appends to the immutable SHA-256 chain. Inspect or export the
                full bundle on{" "}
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
