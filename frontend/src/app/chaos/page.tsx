"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Accent, TitleBlock } from "@/components/Chrome";
import {
  getChaosCatalog,
  runChaosSimulation,
  type ChaosPlaneImpact,
  type ChaosScenario,
  type ChaosSimulateResponse,
  type LedgerHeadSummary,
  type ReceiptPayload,
} from "@/lib/api";

interface PlaneNodeMeta {
  key: "fabric" | "slm" | "llm" | "streaming_3d" | "wam_mot" | "mech_interp";
  code: string;
  label: string;
  subtitle: string;
  x: number;
  y: number;
}

const PLANE_NODES: readonly PlaneNodeMeta[] = [
  {
    key: "fabric",
    code: "L1 · NETWORK",
    label: "Server Network",
    subtitle: "Switch pauses · Chip memory links",
    x: 24,
    y: 54,
  },
  {
    key: "slm",
    code: "L2 · ROUTER",
    label: "Small-Model Router",
    subtitle: "Fast routing · 4-bit weights",
    x: 316,
    y: 54,
  },
  {
    key: "llm",
    code: "L3 · SERVING",
    label: "Large-Model Serving",
    subtitle: "Split chips · Chip memory speed",
    x: 608,
    y: 54,
  },
  {
    key: "streaming_3d",
    code: "L4 · 3D SCENE",
    label: "3D Scene Memory",
    subtitle: "Live camera views · Memory pool",
    x: 24,
    y: 204,
  },
  {
    key: "wam_mot",
    code: "L5 · CONTROL",
    label: "Driving Planner",
    subtitle: "Action loop · Control rate (Hz)",
    x: 316,
    y: 204,
  },
  {
    key: "mech_interp",
    code: "L6 · SAFETY",
    label: "Model Safety",
    subtitle: "Feature dictionary · Fixed detectors",
    x: 608,
    y: 204,
  },
];

const SEVERITY_PRESETS = [0.25, 0.5, 0.75, 1.0] as const;

function statusPalette(status: string | undefined): {
  label: "IMPACTED" | "DEGRADED" | "CONTAINED";
  stroke: string;
  fill: string;
  pillBg: string;
  pillFg: string;
  badgeClass: string;
} {
  const upper = (status || "CONTAINED").toUpperCase();
  if (upper === "IMPACTED") {
    return {
      label: "IMPACTED",
      stroke: "var(--rust)",
      fill: "var(--rust-wash)",
      pillBg: "var(--rust)",
      pillFg: "var(--card)",
      badgeClass: "badge rust",
    };
  }
  if (upper === "DEGRADED") {
    return {
      label: "DEGRADED",
      stroke: "var(--mute)",
      fill: "var(--card)",
      pillBg: "var(--mute)",
      pillFg: "var(--card)",
      badgeClass: "badge warn",
    };
  }
  return {
    label: "CONTAINED",
    stroke: "var(--ink)",
    fill: "var(--sand)",
    pillBg: "var(--ink)",
    pillFg: "var(--card)",
    badgeClass: "badge ok",
  };
}

function watchdogTone(action: string | undefined): "ok" | "warn" | "rust" | "err" {
  const upper = (action || "").toUpperCase();
  if (!upper || upper === "PENDING") return "warn";
  if (
    upper.includes("ROLLBACK") ||
    upper.includes("HALT") ||
    upper.includes("ISOLATE") ||
    upper.includes("BLOCK")
  ) {
    return "err";
  }
  if (upper.includes("REROUTE") || upper.includes("SHED") || upper.includes("THROTTLE")) {
    return "rust";
  }
  if (upper.includes("MONITOR") || upper.includes("CONTAIN")) return "ok";
  return "warn";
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

function formatSigned(val: number | undefined, unit: string, digits = 1): string {
  if (typeof val !== "number" || !Number.isFinite(val)) return "—";
  const sign = val > 0 ? "+" : "";
  return `${sign}${val.toFixed(digits)}${unit}`;
}

function planeLabel(planeKey: string): string {
  const found = PLANE_NODES.find((p) => p.key === planeKey);
  return found ? found.label : planeKey;
}

function ChaosBlastRadiusSvg({
  planeImpacts,
  primaryPlane,
  blastScore,
  faultTitle,
}: {
  planeImpacts: Record<string, ChaosPlaneImpact> | undefined;
  primaryPlane: string | undefined;
  blastScore: number | undefined;
  faultTitle: string | undefined;
}) {
  const W = 880;
  const H = 352;
  const boxW = 248;
  const boxH = 112;

  const getImpact = (key: string): ChaosPlaneImpact => {
    const raw = planeImpacts?.[key];
    if (raw) {
      return {
        status: raw.status || "CONTAINED",
        impact_pct: Number.isFinite(raw.impact_pct) ? Math.max(0, Math.min(100, raw.impact_pct)) : 0,
      };
    }
    return { status: "CONTAINED", impact_pct: 0 };
  };

  const edgeColor = (aKey: string, bKey: string) => {
    const aStatus = getImpact(aKey).status.toUpperCase();
    const bStatus = getImpact(bKey).status.toUpperCase();
    if (aStatus === "IMPACTED" && bStatus === "IMPACTED") return "var(--rust)";
    if (aStatus === "IMPACTED" || bStatus === "IMPACTED") return "var(--mute)";
    if (aStatus === "DEGRADED" || bStatus === "DEGRADED") return "var(--mute)";
    return "var(--line-strong)";
  };

  // Horizontal and vertical links between the 6 layer blocks
  const links: {
    id: string;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    from: string;
    to: string;
  }[] = [
    // Top row: fabric -> slm -> llm
    {
      id: "fabric-slm",
      x1: 24 + boxW,
      y1: 54 + boxH / 2,
      x2: 316,
      y2: 54 + boxH / 2,
      from: "fabric",
      to: "slm",
    },
    {
      id: "slm-llm",
      x1: 316 + boxW,
      y1: 54 + boxH / 2,
      x2: 608,
      y2: 54 + boxH / 2,
      from: "slm",
      to: "llm",
    },
    // Bottom row: streaming_3d -> wam_mot -> mech_interp
    {
      id: "3d-wam",
      x1: 24 + boxW,
      y1: 204 + boxH / 2,
      x2: 316,
      y2: 204 + boxH / 2,
      from: "streaming_3d",
      to: "wam_mot",
    },
    {
      id: "wam-mech",
      x1: 316 + boxW,
      y1: 204 + boxH / 2,
      x2: 608,
      y2: 204 + boxH / 2,
      from: "wam_mot",
      to: "mech_interp",
    },
    // Vertical cross-layer connections
    {
      id: "fabric-3d",
      x1: 24 + boxW / 2,
      y1: 54 + boxH,
      x2: 24 + boxW / 2,
      y2: 204,
      from: "fabric",
      to: "streaming_3d",
    },
    {
      id: "slm-wam",
      x1: 316 + boxW / 2,
      y1: 54 + boxH,
      x2: 316 + boxW / 2,
      y2: 204,
      from: "slm",
      to: "wam_mot",
    },
    {
      id: "llm-mech",
      x1: 608 + boxW / 2,
      y1: 54 + boxH,
      x2: 608 + boxW / 2,
      y2: 204,
      from: "llm",
      to: "mech_interp",
    },
  ];

  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "1369px" }}><svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-label={`6-Layer Failure Spread Map${faultTitle ? ` for ${faultTitle}` : ""}`}
      data-testid="chaos-blast-svg"
      style={{ display: "block", width: "100%", height: "auto" }}
    >
      {/* Outer border */}
      <rect
        x="1"
        y="1"
        width={W - 2}
        height={H - 2}
        rx="6"
        fill="var(--card)"
        stroke="var(--line)"
        strokeWidth="1.5"
      />

      {/* Header bar */}
      <text
        x="24"
        y="24"
        fill="var(--mute)"
        fontFamily="JetBrains Mono, monospace"
        fontSize="10.5"
        letterSpacing="0.8"
      >
        FIG 11.1 · HOW FAR ONE FAILURE SPREADS ACROSS 6 LAYERS
      </text>
      <text
        x={W - 24}
        y="24"
        textAnchor="end"
        fill={
          typeof blastScore === "number" && blastScore >= 60
            ? "var(--rust)"
            : typeof blastScore === "number" && blastScore >= 30
            ? "var(--mute)"
            : "var(--ink)"
        }
        fontFamily="JetBrains Mono, monospace"
        fontSize="10.5"
        fontWeight="500"
      >
        {typeof blastScore === "number"
          ? `FAILURE SPREAD SCORE: ${blastScore.toFixed(1)} / 100`
          : "AWAITING FAULT TEST"}
      </text>
      <line x1="24" y1="35" x2={W - 24} y2="35" stroke="var(--line)" strokeWidth="1" />

      {/* Connecting links */}
      {links.map((lk) => {
        const stroke = edgeColor(lk.from, lk.to);
        const active = stroke !== "var(--line-strong)";
        return (
          <g key={lk.id}>
            <line
              x1={lk.x1}
              y1={lk.y1}
              x2={lk.x2}
              y2={lk.y2}
              stroke={stroke}
              strokeWidth={active ? "2.5" : "1.5"}
              strokeDasharray={active ? undefined : "4 4"}
            />
            <circle cx={(lk.x1 + lk.x2) / 2} cy={(lk.y1 + lk.y2) / 2} r="3" fill={stroke} />
          </g>
        );
      })}

      {/* 6 Layer Blocks */}
      {PLANE_NODES.map((node) => {
        const impact = getImpact(node.key);
        const pal = statusPalette(impact.status);
        const isPrimary = primaryPlane === node.key;
        const barMaxW = boxW - 28;
        const barFillW = Math.max(0, Math.min(barMaxW, (impact.impact_pct / 100) * barMaxW));

        return (
          <g key={node.key} data-testid={`chaos-plane-node-${node.key}`}>
            <rect
              x={node.x}
              y={node.y}
              width={boxW}
              height={boxH}
              rx="6"
              fill={pal.fill}
              stroke={pal.stroke}
              strokeWidth={isPrimary ? "3" : "1.75"}
            />

            {/* Layer code */}
            <text
              x={node.x + 14}
              y={node.y + 21}
              fill="var(--mute)"
              fontFamily="JetBrains Mono, monospace"
              fontSize="10"
              fontWeight="500"
            >
              {node.code}
            </text>

            {/* Status pill */}
            <rect
              x={node.x + boxW - 88}
              y={node.y + 9}
              width="76"
              height="18"
              rx="3"
              fill={pal.pillBg}
            />
            <text
              x={node.x + boxW - 50}
              y={node.y + 21}
              textAnchor="middle"
              fill={pal.pillFg}
              fontFamily="JetBrains Mono, monospace"
              fontSize="9.5"
              fontWeight="500"
            >
              {pal.label}
            </text>

            {/* Layer title */}
            <text
              x={node.x + 14}
              y={node.y + 46}
              fill="var(--ink)"
              fontFamily="Source Serif 4, Georgia, serif"
              fontSize="17.5"
            >
              {node.label}
            </text>

            {/* Layer subtitle */}
            <text
              x={node.x + 14}
              y={node.y + 64}
              fill="var(--mute)"
              fontFamily="Inter Tight, sans-serif"
              fontSize="11.5"
            >
              {node.subtitle}
            </text>

            {/* Primary fault tag if origin */}
            {isPrimary && (
              <text
                x={node.x + boxW - 14}
                y={node.y + 64}
                textAnchor="end"
                fill="var(--rust)"
                fontFamily="JetBrains Mono, monospace"
                fontSize="9"
                fontWeight="500"
              >
                ORIGIN
              </text>
            )}

            {/* Impact meter track */}
            <rect
              x={node.x + 14}
              y={node.y + 77}
              width={barMaxW}
              height="8"
              rx="2"
              fill="var(--sand)"
              stroke="var(--line)"
              strokeWidth="0.75"
            />
            {barFillW > 0 && (
              <rect
                x={node.x + 14}
                y={node.y + 77}
                width={barFillW}
                height="8"
                rx="2"
                fill={pal.stroke}
              />
            )}

            {/* Live impact percentage readout */}
            <text
              x={node.x + 14}
              y={node.y + 101}
              fill="var(--mute)"
              fontFamily="JetBrains Mono, monospace"
              fontSize="10"
            >
              LAYER IMPACT
            </text>
            <text
              x={node.x + boxW - 14}
              y={node.y + 101}
              textAnchor="end"
              fill={pal.stroke}
              fontFamily="JetBrains Mono, monospace"
              fontSize="11.5"
              fontWeight="500"
            >
              {`${impact.impact_pct.toFixed(1)}%`}
            </text>
          </g>
        );
      })}

      {/* Legend footer */}
      <g transform="translate(24, 333)">
        <rect x="0" y="-9" width="10" height="10" rx="2" fill="var(--rust)" />
        <text
          x="16"
          y="0"
          fill="var(--ink)"
          fontFamily="JetBrains Mono, monospace"
          fontSize="10"
        >
          IMPACTED (var(--rust))
        </text>

        <rect x="172" y="-9" width="10" height="10" rx="2" fill="var(--mute)" />
        <text
          x="188"
          y="0"
          fill="var(--ink)"
          fontFamily="JetBrains Mono, monospace"
          fontSize="10"
        >
          DEGRADED (var(--mute))
        </text>

        <rect x="344" y="-9" width="10" height="10" rx="2" fill="var(--ink)" />
        <text
          x="360"
          y="0"
          fill="var(--ink)"
          fontFamily="JetBrains Mono, monospace"
          fontSize="10"
        >
          CONTAINED (var(--ink))
        </text>

        <text
          x={W - 48}
          y="0"
          textAnchor="end"
          fill="var(--mute)"
          fontFamily="JetBrains Mono, monospace"
          fontSize="10"
        >
          CPU EQUATION PROPAGATION · NOT LIVE CLUSTER MEASUREMENTS
        </text>
      </g>
    </svg></div>
  );
}

export default function Sheet11ChaosPage() {
  const [scenarios, setScenarios] = useState<ChaosScenario[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [selectedFaultId, setSelectedFaultId] = useState<string>("roce_pfc_pause_storm");
  const [severity, setSeverity] = useState<number>(0.75);
  const [workspaceId, setWorkspaceId] = useState<string>("prod-chaos-us-west");

  const [simResponse, setSimResponse] = useState<ChaosSimulateResponse | null>(null);
  const [running, setRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const executeChaos = useCallback(
    async (faultId: string, sev: number, ws: string) => {
      setRunning(true);
      setErrorMsg(null);
      try {
        const res = await runChaosSimulation({
          fault_id: faultId,
          severity: sev,
          workspace_id: ws.trim() || "prod-chaos-us-west",
        });
        setSimResponse(res);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to run chaos fault-injection simulation."
        );
      } finally {
        setRunning(false);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    setCatalogLoading(true);
    getChaosCatalog()
      .then((res) => {
        if (!active) return;
        setScenarios(res.scenarios || []);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : "Failed to load chaos fault catalog.");
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });

    // Auto-run roce_pfc_pause_storm on mount
    void executeChaos("roce_pfc_pause_storm", 0.75, "prod-chaos-us-west");

    return () => {
      active = false;
    };
  }, [executeChaos]);

  const handleSelectScenario = (faultId: string) => {
    setSelectedFaultId(faultId);
    void executeChaos(faultId, severity, workspaceId);
  };

  const handleRunClick = () => {
    void executeChaos(selectedFaultId, severity, workspaceId);
  };

  const handleDownloadPostmortem = () => {
    const md = simResponse?.chaos?.postmortem_markdown;
    if (!md || typeof window === "undefined") return;
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${simResponse.chaos.fault_id || "chaos"}-postmortem-passport.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const chaos = simResponse?.chaos ?? null;
  const receipt = simResponse?.receipt ?? null;
  const ledgerHead = simResponse?.ledger_head ?? null;
  const deltas = chaos?.baseline_vs_faulted ?? null;

  return (
    <>
      {/* Coffee-Cream-Espresso Dark-Ink Hero */}
      <section className="dk band">
        <div className="wrap">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: 24,
            }}
          >
            <div style={{ maxWidth: 740, minWidth: 0 }}>
              <p className="eyebrow">Sheet 11 / 11 · Fault &amp; Failure Impact Check</p>
              <h1 style={{ marginTop: 10 }}>
                <Accent text="Test *one failure on purpose*, before a live outage breaks all six layers." />
              </h1>
              <p className="lead">
                Because all six layers share memory, network links, and timing budgets, a fault in
                one layer slows or blinds the others. Simulate a failure, see how far the impact
                spreads, verify the automatic recovery rule, and export a SHA-256 stamped incident
                report.
              </p>

              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 22 }}>
                <Link href="/decision" className="cta ghost" prefetch={false}>
                  Sheet 10 · Pre-Flight Release Check
                </Link>
                <Link href="/rollout" className="cta ghost" prefetch={false}>
                  Sheet 08 · Staged Rollout &amp; Auto-Rollback
                </Link>
                <Link href="/evidence" className="cta ghost" prefetch={false}>
                  Sheet 04 · Evidence &amp; Audit Log
                </Link>
              </div>
            </div>

            <TitleBlock
              sheet="SHEET 11 / 11"
              title="Fault & Failure Impact"
              rev="REV 10.0"
              date="2026-12"
              status="CPU EQUATIONS"
              dark
            />
          </div>

          {/* 4 Hero Telemetry Tiles */}
          <div className="grid g4" style={{ marginTop: 32 }}>
            <div className="kpi-card">
              <p className="eyebrow">Failure Spread Score</p>
              <div className="kpi-val num" data-testid="chaos-blast-score">
                {chaos ? `${chaos.blast_radius_score.toFixed(1)}` : "—"}
              </div>
              <p className="kpi-sub">0–100 score showing how far one fault spreads across layers.</p>
            </div>

            <div className="kpi-card">
              <p className="eyebrow">Estimated Recovery Time</p>
              <div className="kpi-val num" data-testid="chaos-mttr">
                {chaos ? `${chaos.mttr_simulated_sec.toFixed(1)}s` : "—"}
              </div>
              <p className="kpi-sub">Estimated seconds for automatic containment and recovery.</p>
            </div>

            <div className="kpi-card">
              <p className="eyebrow">Affected Layers</p>
              <div className="kpi-val num">
                {chaos ? `${(chaos.affected_planes || []).length} / 6` : "—"}
              </div>
              <p className="kpi-sub">
                {chaos
                  ? `First failed layer: ${planeLabel(chaos.primary_plane)}`
                  : "Waiting for fault simulation."}
              </p>
            </div>

            <div className="kpi-card">
              <p className="eyebrow">Automatic Recovery Action</p>
              <div style={{ margin: "10px 0 6px" }}>
                <span
                  className={`badge ${watchdogTone(chaos?.watchdog_action)}`}
                  data-testid="chaos-watchdog-action"
                  style={{ whiteSpace: "normal", lineHeight: 1.3 }}
                >
                  {chaos?.watchdog_action || "PENDING"}
                </span>
              </div>
              <p className="kpi-sub">Rule triggered automatically by this failure pattern.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Fault Test Section */}
      <section className="band">
        <div className="wrap">
          {errorMsg && (
            <div
              className="notice falsifier"
              role="alert"
              style={{ marginBottom: 20, borderColor: "var(--err)" }}
            >
              <p className="eyebrow" style={{ color: "var(--err)" }}>
                Fault Simulation Error
              </p>
              <p style={{ margin: "6px 0 0", fontSize: 14 }}>{errorMsg}</p>
            </div>
          )}

          {/* 6 Clickable Fault Scenario Cards */}
          <div>
            <p className="eyebrow">Step 01 · Choose a Fault to Test (6 Scenarios)</p>
            <h2 style={{ marginTop: 6 }}>
              <Accent text="Pick a *single-layer failure* to simulate." />
            </h2>

            {catalogLoading && scenarios.length === 0 ? (
              <div className="card" style={{ marginTop: 16 }}>
                <p className="mono" style={{ fontSize: 14 }}>
                  Loading fault scenarios from /api/v1/chaos/catalog…
                </p>
              </div>
            ) : (
              <div className="grid g3" style={{ marginTop: 18 }}>
                {scenarios.map((sc) => {
                  const selected = sc.fault_id === selectedFaultId;
                  return (
                    <button
                      key={sc.fault_id}
                      type="button"
                      data-testid={`chaos-card-${sc.fault_id}`}
                      aria-pressed={selected}
                      onClick={() => handleSelectScenario(sc.fault_id)}
                      className="card"
                      style={{
                        textAlign: "left",
                        cursor: "pointer",
                        borderColor: selected ? "var(--rust)" : "var(--line)",
                        borderWidth: selected ? 2 : 1,
                        background: selected ? "var(--rust-wash)" : "var(--card)",
                        fontFamily: "inherit",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                          width: "100%",
                        }}
                      >
                        <span className="badge">{planeLabel(sc.primary_plane)}</span>
                        {selected && <span className="badge rust">ACTIVE FAULT</span>}
                      </div>
                      <h3 style={{ fontSize: 19, color: "var(--ink)", marginTop: 4 }}>
                        {sc.fault_title}
                      </h3>
                      <p style={{ fontSize: 14, color: "var(--mute)" }}>{sc.summary}</p>
                      <span
                        className="mono"
                        style={{ fontSize: 14, color: "var(--mute)", marginTop: "auto" }}
                      >
                        id: {sc.fault_id}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Severity Controls + 6-Layer Failure Spread SVG */}
          <div className="split-bench" style={{ marginTop: 32 }}>
            {/* Left Column: Fault Severity & Test Controls */}
            <aside className="card">
              <p className="eyebrow">Step 02 · Fault Severity &amp; Scope</p>
              <h3>Test Parameters</h3>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="chaos-severity-slider">Fault Severity</label>
                  <span className="slider-val num" data-testid="chaos-severity-val">
                    {severity.toFixed(2)}×
                  </span>
                </div>
                <input
                  id="chaos-severity-slider"
                  data-testid="chaos-severity-slider"
                  type="range"
                  min={0.25}
                  max={1.0}
                  step={0.05}
                  value={severity}
                  onChange={(e) => setSeverity(Number(e.target.value))}
                />
                <div className="seg" style={{ marginTop: 6 }}>
                  {SEVERITY_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      aria-pressed={Math.abs(severity - preset) < 0.001}
                      onClick={() => setSeverity(preset)}
                      style={{ minHeight: 44, padding: "0 10px", fontSize: 14 }}
                    >
                      {preset.toFixed(2)}×
                    </button>
                  ))}
                </div>
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <label htmlFor="chaos-workspace-input">Workspace ID</label>
                </div>
                <input
                  id="chaos-workspace-input"
                  type="text"
                  value={workspaceId}
                  onChange={(e) => setWorkspaceId(e.target.value)}
                  placeholder="prod-chaos-us-west"
                />
              </div>

              <button
                type="button"
                className="cta rust"
                data-testid="run-chaos-btn"
                disabled={running}
                onClick={handleRunClick}
                style={{ width: "100%", marginTop: 6 }}
              >
                {running ? "Running Fault Test…" : "Run Fault Test & Stamp Report"}
              </button>

              {/* SHA-256 Provenance Receipt */}
              <div className="receipt-box" style={{ marginTop: 12 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <span style={{ fontWeight: 500 }}>SHA-256 FAULT TEST RECEIPT</span>
                  <span className="badge warn">
                    {chaos?.review_status || "draft_awaiting_meaning_review"}
                  </span>
                </div>
                <div>
                  <span style={{ color: "var(--mute)" }}>Receipt ID: </span>
                  <span data-testid="chaos-receipt-id" style={{ fontWeight: 500 }}>
                    {receipt?.receipt_id || "—"}
                  </span>
                </div>
                <div className="receipt-hash" data-testid="chaos-receipt-sha256">
                  {formatReceiptHash(receipt)}
                </div>
                <div>
                  <span style={{ color: "var(--mute)" }}>Ledger Head: </span>
                  <span style={{ wordBreak: "break-all" }}>{formatLedgerHead(ledgerHead)}</span>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <span className="badge">
                    hardware_validated: {String(chaos?.hardware_validated ?? false)}
                  </span>
                  <span className="badge">
                    claims_allowed: {String(chaos?.claims_allowed ?? false)}
                  </span>
                </div>
              </div>
            </aside>

            {/* Right Column: 6-Layer Failure Spread SVG + Deltas + Disproof */}
            <div style={{ display: "flex", flexDirection: "column", gap: 20, minWidth: 0 }}>
              <div className="sheet">
                <ChaosBlastRadiusSvg
                  planeImpacts={chaos?.plane_impacts}
                  primaryPlane={chaos?.primary_plane}
                  blastScore={chaos?.blast_radius_score}
                  faultTitle={chaos?.fault_title}
                />
                <div className="figfoot">
                  <p className="cap">
                    {chaos
                      ? `Simulated "${chaos.fault_title}" at ${chaos.severity.toFixed(
                          2
                        )}× severity on ${planeLabel(chaos.primary_plane)}. Automatic action: ${
                          chaos.watchdog_action
                        }.`
                      : "Select a fault scenario and severity to see how far the impact spreads."}
                  </p>
                  <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                    6 LAYERS · LIVE SVG
                  </span>
                </div>
              </div>

              {/* Baseline vs. Faulted Delta Cards */}
              <div className="grid g4">
                <div className="card" style={{ padding: 14 }}>
                  <p className="eyebrow">First-Word Wait Change</p>
                  <div
                    className="num"
                    style={{
                      fontFamily: "Source Serif 4, Georgia, serif",
                      fontSize: 26,
                      color: "var(--ink)",
                    }}
                  >
                    {formatSigned(deltas?.ttft_delta_ms, " ms", 1)}
                  </div>
                  <p style={{ fontSize: 14 }}>Extra wait before the first word appears.</p>
                </div>

                <div className="card" style={{ padding: 14 }}>
                  <p className="eyebrow">Between-Word Wait Change</p>
                  <div
                    className="num"
                    style={{
                      fontFamily: "Source Serif 4, Georgia, serif",
                      fontSize: 26,
                      color: "var(--ink)",
                    }}
                  >
                    {formatSigned(deltas?.tpot_delta_ms, " ms", 1)}
                  </div>
                  <p style={{ fontSize: 14 }}>Extra wait between each output word.</p>
                </div>

                <div className="card" style={{ padding: 14 }}>
                  <p className="eyebrow">Cost Multiplier</p>
                  <div
                    className="num"
                    style={{
                      fontFamily: "Source Serif 4, Georgia, serif",
                      fontSize: 26,
                      color: (deltas?.cost_multiplier_x ?? 1) > 1.2 ? "var(--mute)" : "var(--ink)",
                    }}
                  >
                    {deltas ? `${deltas.cost_multiplier_x.toFixed(2)}×` : "—"}
                  </div>
                  <p style={{ fontSize: 14 }}>How much serving cost rises under this fault.</p>
                </div>

                <div className="card" style={{ padding: 14 }}>
                  <p className="eyebrow">Chip Memory Change</p>
                  <div
                    className="num"
                    style={{
                      fontFamily: "Source Serif 4, Georgia, serif",
                      fontSize: 26,
                      color: "var(--ink)",
                    }}
                  >
                    {formatSigned(deltas?.vram_delta_gb, " GB", 2)}
                  </div>
                  <p style={{ fontSize: 14 }}>
                    Safety status: <span className="mono">{deltas?.safety_verdict || "—"}</span>
                  </p>
                </div>
              </div>

              {/* Observable Disproof Condition */}
              <div className="notice falsifier">
                <p className="eyebrow">What Would Prove This Wrong</p>
                <p style={{ margin: "6px 0 0", fontSize: 14, color: "var(--ink)" }}>
                  {chaos?.disproof_condition ||
                    "Run a fault test to see the exact live measurement that would disprove this failure-spread calculation."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Incident Report Markdown Preview + Download Band */}
      <section className="band band-sand">
        <div className="wrap">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "flex-end",
              gap: 16,
            }}
          >
            <div>
              <p className="eyebrow">Step 03 · Incident Report</p>
              <h2 style={{ marginTop: 6 }}>
                <Accent text="Export the *SHA-256 stamped* incident report." />
              </h2>
              <p className="lead" style={{ marginTop: 8 }}>
                Generated directly from the simulated fault, affected-layer numbers, and automatic
                recovery rule. Hardware validation stays explicitly false until tested on live
                servers.
              </p>
            </div>

            <button
              type="button"
              className="cta"
              data-testid="download-postmortem-btn"
              disabled={!chaos?.postmortem_markdown}
              onClick={handleDownloadPostmortem}
            >
              Download Incident Report (.md)
            </button>
          </div>

          <div
            className="sheet"
            data-testid="chaos-postmortem"
            style={{ marginTop: 20, background: "var(--card)" }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
                borderBottom: "1px solid var(--line)",
                paddingBottom: 10,
                marginBottom: 12,
              }}
            >
              <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                {chaos
                  ? `${chaos.fault_id}-postmortem-passport.md`
                  : "postmortem-passport.md"}
              </span>
              <span className="badge">
                {chaos ? `SEVERITY ${chaos.severity.toFixed(2)}×` : "PENDING"}
              </span>
            </div>
            <pre
              className="mono"
              style={{
                margin: 0,
                fontSize: 14,
                lineHeight: 1.55,
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
                overflowX: "auto",
                color: "var(--ink)",
              }}
            >
              {chaos?.postmortem_markdown || "Waiting for fault simulation…"}
            </pre>
          </div>
        </div>
      </section>
    </>
  );
}
