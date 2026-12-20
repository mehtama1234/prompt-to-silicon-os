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
    code: "P1 · WIRE",
    label: "AI Fabric & RDMA",
    subtitle: "RoCEv2 · PFC · ECN · RPKI",
    x: 24,
    y: 54,
  },
  {
    key: "slm",
    code: "P2 · ROUTER",
    label: "SLM & Cascade",
    subtitle: "Edge Router · INT4 · EAGLE",
    x: 316,
    y: 54,
  },
  {
    key: "llm",
    code: "P3 · SERVING",
    label: "LLM Inference",
    subtitle: "xPyD · Prefill/Decode · HBM3",
    x: 608,
    y: 54,
  },
  {
    key: "streaming_3d",
    code: "P4 · 3D SCENE",
    label: "Streaming 3D",
    subtitle: "ReCoSplat · Scene KV Pool",
    x: 24,
    y: 204,
  },
  {
    key: "wam_mot",
    code: "P5 · CONTROL",
    label: "WAM MoT",
    subtitle: "DriveMoT · Control Hz",
    x: 316,
    y: 204,
  },
  {
    key: "mech_interp",
    code: "P6 · SAFETY",
    label: "Mech Interp",
    subtitle: "SAE · MIB Track 2 · Probes",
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
      stroke: "#9b4019",
      fill: "#faeee8",
      pillBg: "#9b4019",
      pillFg: "#fbf8f2",
      badgeClass: "badge rust",
    };
  }
  if (upper === "DEGRADED") {
    return {
      label: "DEGRADED",
      stroke: "#9a5a14",
      fill: "#fbf3e4",
      pillBg: "#9a5a14",
      pillFg: "#fbf8f2",
      badgeClass: "badge warn",
    };
  }
  return {
    label: "CONTAINED",
    stroke: "#266541",
    fill: "#edf5ef",
    pillBg: "#266541",
    pillFg: "#fbf8f2",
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
    if (aStatus === "IMPACTED" && bStatus === "IMPACTED") return "#9b4019";
    if (aStatus === "IMPACTED" || bStatus === "IMPACTED") return "#9a5a14";
    if (aStatus === "DEGRADED" || bStatus === "DEGRADED") return "#9a5a14";
    return "#b9ab97";
  };

  // Horizontal and vertical architectural links between the 6 plane blocks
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
    // Vertical cross-plane buses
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
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-label={`6-Plane Blast-Radius Topology Map${faultTitle ? ` for ${faultTitle}` : ""}`}
      data-testid="chaos-blast-svg"
      style={{ display: "block", width: "100%", height: "auto" }}
    >
      {/* Outer drafting sheet border */}
      <rect
        x="1"
        y="1"
        width={W - 2}
        height={H - 2}
        rx="6"
        fill="#fbf8f2"
        stroke="#dccfba"
        strokeWidth="1.5"
      />

      {/* Header bar */}
      <text
        x="24"
        y="24"
        fill="#5e5045"
        fontFamily="JetBrains Mono, monospace"
        fontSize="10.5"
        letterSpacing="0.8"
      >
        FIG 11.1 · 6-PLANE FAULT PROPAGATION &amp; BLAST-RADIUS TOPOLOGY
      </text>
      <text
        x={W - 24}
        y="24"
        textAnchor="end"
        fill={
          typeof blastScore === "number" && blastScore >= 60
            ? "#9b4019"
            : typeof blastScore === "number" && blastScore >= 30
            ? "#9a5a14"
            : "#266541"
        }
        fontFamily="JetBrains Mono, monospace"
        fontSize="10.5"
        fontWeight="500"
      >
        {typeof blastScore === "number"
          ? `BLAST RADIUS SCORE: ${blastScore.toFixed(1)} / 100`
          : "AWAITING FAULT INJECTION"}
      </text>
      <line x1="24" y1="35" x2={W - 24} y2="35" stroke="#dccfba" strokeWidth="1" />

      {/* Connecting bus conduits */}
      {links.map((lk) => {
        const stroke = edgeColor(lk.from, lk.to);
        const active = stroke !== "#b9ab97";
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

      {/* 6 Plane Architectural Blocks */}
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

            {/* Plane code */}
            <text
              x={node.x + 14}
              y={node.y + 21}
              fill="#5e5045"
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

            {/* Plane title */}
            <text
              x={node.x + 14}
              y={node.y + 46}
              fill="#211a16"
              fontFamily="Fraunces, Georgia, serif"
              fontSize="17.5"
            >
              {node.label}
            </text>

            {/* Plane subtitle */}
            <text
              x={node.x + 14}
              y={node.y + 64}
              fill="#5e5045"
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
                fill="#9b4019"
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
              fill="#ece4d5"
              stroke="#dccfba"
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
              fill="#5e5045"
              fontFamily="JetBrains Mono, monospace"
              fontSize="10"
            >
              PLANE IMPACT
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
        <rect x="0" y="-9" width="10" height="10" rx="2" fill="#9b4019" />
        <text
          x="16"
          y="0"
          fill="#211a16"
          fontFamily="JetBrains Mono, monospace"
          fontSize="10"
        >
          IMPACTED (#9b4019)
        </text>

        <rect x="172" y="-9" width="10" height="10" rx="2" fill="#9a5a14" />
        <text
          x="188"
          y="0"
          fill="#211a16"
          fontFamily="JetBrains Mono, monospace"
          fontSize="10"
        >
          DEGRADED (#9a5a14)
        </text>

        <rect x="344" y="-9" width="10" height="10" rx="2" fill="#266541" />
        <text
          x="360"
          y="0"
          fill="#211a16"
          fontFamily="JetBrains Mono, monospace"
          fontSize="10"
        >
          CONTAINED (#266541)
        </text>

        <text
          x={W - 48}
          y="0"
          textAnchor="end"
          fill="#5e5045"
          fontFamily="JetBrains Mono, monospace"
          fontSize="10"
        >
          ZERO-GPU ANALYTICAL PROPAGATION · NOT LIVE CLUSTER TELEMETRY
        </text>
      </g>
    </svg>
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
              <p className="eyebrow">Sheet 11 / 11 · Fault-Injection &amp; Blast-Radius War Room</p>
              <h1 style={{ marginTop: 10 }}>
                <Accent text="Break one plane *on purpose*, before production breaks all six." />
              </h1>
              <p className="lead">
                Inject deterministic faults across AI Fabrics, SLM cascades, LLM serving, Streaming
                3D scene memory, WAM controllers, and Mechanistic Interpretability monitors. Trace
                exact cross-plane propagation, verify the automated watchdog response, and export a
                SHA-256 stamped Post-Mortem Passport.
              </p>

              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 22 }}>
                <Link href="/decision" className="cta ghost" prefetch={false}>
                  Sheet 10 · Pre-Flight Gate
                </Link>
                <Link href="/rollout" className="cta ghost" prefetch={false}>
                  Sheet 08 · Canary Watchdog
                </Link>
                <Link href="/evidence" className="cta ghost" prefetch={false}>
                  Sheet 04 · Audit Ledger
                </Link>
              </div>
            </div>

            <TitleBlock
              sheet="SHEET 11 / 11"
              title="Chaos & Blast Radius"
              rev="REV 10.0"
              date="2026-12"
              status="ZERO-GPU SIM"
              dark
            />
          </div>

          {/* 4 Hero Telemetry Tiles */}
          <div className="grid g4" style={{ marginTop: 32 }}>
            <div className="kpi-card">
              <p className="eyebrow">Blast Radius Score</p>
              <div className="kpi-val num" data-testid="chaos-blast-score">
                {chaos ? `${chaos.blast_radius_score.toFixed(1)}` : "—"}
              </div>
              <p className="kpi-sub">0–100 composite cross-plane propagation index.</p>
            </div>

            <div className="kpi-card">
              <p className="eyebrow">Simulated MTTR</p>
              <div className="kpi-val num" data-testid="chaos-mttr">
                {chaos ? `${chaos.mttr_simulated_sec.toFixed(1)}s` : "—"}
              </div>
              <p className="kpi-sub">Estimated time for watchdog containment &amp; recovery.</p>
            </div>

            <div className="kpi-card">
              <p className="eyebrow">Affected Planes</p>
              <div className="kpi-val num">
                {chaos ? `${(chaos.affected_planes || []).length} / 6` : "—"}
              </div>
              <p className="kpi-sub">
                {chaos
                  ? `Primary origin: ${planeLabel(chaos.primary_plane)}`
                  : "Waiting for fault simulation."}
              </p>
            </div>

            <div className="kpi-card">
              <p className="eyebrow">Watchdog Action</p>
              <div style={{ margin: "10px 0 6px" }}>
                <span
                  className={`badge ${watchdogTone(chaos?.watchdog_action)}`}
                  data-testid="chaos-watchdog-action"
                  style={{ whiteSpace: "normal", lineHeight: 1.3 }}
                >
                  {chaos?.watchdog_action || "PENDING"}
                </span>
              </div>
              <p className="kpi-sub">Automated mitigation policy triggered by fault signature.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Chaos Injection Bench */}
      <section className="band">
        <div className="wrap">
          {errorMsg && (
            <div
              className="notice falsifier"
              role="alert"
              style={{ marginBottom: 20, borderColor: "#a23026" }}
            >
              <p className="eyebrow" style={{ color: "#a23026" }}>
                Chaos Simulation Error
              </p>
              <p style={{ margin: "6px 0 0", fontSize: 14 }}>{errorMsg}</p>
            </div>
          )}

          {/* 6 Clickable Fault-Injection Scenario Cards */}
          <div>
            <p className="eyebrow">Step 01 · Select Fault-Injection Scenario (6 Catalog Faults)</p>
            <h2 style={{ marginTop: 6 }}>
              <Accent text="Choose a *primary plane fault* to inject." />
            </h2>

            {catalogLoading && scenarios.length === 0 ? (
              <div className="card" style={{ marginTop: 16 }}>
                <p className="mono" style={{ fontSize: 13 }}>
                  Loading chaos fault catalog from /api/v1/chaos/catalog…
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
                        borderColor: selected ? "#9b4019" : "var(--line)",
                        borderWidth: selected ? 2 : 1,
                        background: selected ? "#faeee8" : "var(--paper)",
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
                      <p style={{ fontSize: 14, color: "var(--ink-soft)" }}>{sc.summary}</p>
                      <span
                        className="mono"
                        style={{ fontSize: 11, color: "#5e5045", marginTop: "auto" }}
                      >
                        id: {sc.fault_id}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Severity Controls + 6-Plane Blast-Radius SVG */}
          <div className="split-bench" style={{ marginTop: 32 }}>
            {/* Left Column: Fault Severity & Injection Controls */}
            <aside className="card">
              <p className="eyebrow">Step 02 · Fault Severity &amp; Scope</p>
              <h3>Injection Parameters</h3>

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
                      style={{ minHeight: 34, padding: "0 10px", fontSize: 12 }}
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
                {running ? "Injecting Fault…" : "Inject Fault & Stamp Post-Mortem"}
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
                  <span style={{ fontWeight: 500 }}>SHA-256 CHAOS RECEIPT</span>
                  <span className="badge warn">
                    {chaos?.review_status || "draft_awaiting_meaning_review"}
                  </span>
                </div>
                <div>
                  <span style={{ color: "#5e5045" }}>Receipt ID: </span>
                  <span data-testid="chaos-receipt-id" style={{ fontWeight: 500 }}>
                    {receipt?.receipt_id || "—"}
                  </span>
                </div>
                <div className="receipt-hash" data-testid="chaos-receipt-sha256">
                  {formatReceiptHash(receipt)}
                </div>
                <div>
                  <span style={{ color: "#5e5045" }}>Ledger Head: </span>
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

            {/* Right Column: 6-Plane Blast-Radius SVG + Deltas + Disproof */}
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
                      ? `Injected "${chaos.fault_title}" at ${chaos.severity.toFixed(
                          2
                        )}× severity on ${planeLabel(chaos.primary_plane)}. Watchdog: ${
                          chaos.watchdog_action
                        }.`
                      : "Select a fault scenario and severity to map cross-plane propagation."}
                  </p>
                  <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                    6 PLANES · LIVE SVG
                  </span>
                </div>
              </div>

              {/* Baseline vs. Faulted Delta Cards */}
              <div className="grid g4">
                <div className="card" style={{ padding: 14 }}>
                  <p className="eyebrow">TTFT Delta</p>
                  <div
                    className="num"
                    style={{
                      fontFamily: "Fraunces, Georgia, serif",
                      fontSize: 26,
                      color: (deltas?.ttft_delta_ms ?? 0) > 0 ? "#9b4019" : "#266541",
                    }}
                  >
                    {formatSigned(deltas?.ttft_delta_ms, " ms", 1)}
                  </div>
                  <p style={{ fontSize: 12 }}>Time-to-first-token degradation.</p>
                </div>

                <div className="card" style={{ padding: 14 }}>
                  <p className="eyebrow">TPOT Delta</p>
                  <div
                    className="num"
                    style={{
                      fontFamily: "Fraunces, Georgia, serif",
                      fontSize: 26,
                      color: (deltas?.tpot_delta_ms ?? 0) > 0 ? "#9b4019" : "#266541",
                    }}
                  >
                    {formatSigned(deltas?.tpot_delta_ms, " ms", 1)}
                  </div>
                  <p style={{ fontSize: 12 }}>Time-per-output-token shift.</p>
                </div>

                <div className="card" style={{ padding: 14 }}>
                  <p className="eyebrow">Cost Multiplier</p>
                  <div
                    className="num"
                    style={{
                      fontFamily: "Fraunces, Georgia, serif",
                      fontSize: 26,
                      color: (deltas?.cost_multiplier_x ?? 1) > 1.2 ? "#9a5a14" : "#211a16",
                    }}
                  >
                    {deltas ? `${deltas.cost_multiplier_x.toFixed(2)}×` : "—"}
                  </div>
                  <p style={{ fontSize: 12 }}>Effective serving cost inflation.</p>
                </div>

                <div className="card" style={{ padding: 14 }}>
                  <p className="eyebrow">VRAM Delta</p>
                  <div
                    className="num"
                    style={{
                      fontFamily: "Fraunces, Georgia, serif",
                      fontSize: 26,
                      color: (deltas?.vram_delta_gb ?? 0) > 0 ? "#9b4019" : "#211a16",
                    }}
                  >
                    {formatSigned(deltas?.vram_delta_gb, " GB", 2)}
                  </div>
                  <p style={{ fontSize: 12 }}>
                    Safety: <span className="mono">{deltas?.safety_verdict || "—"}</span>
                  </p>
                </div>
              </div>

              {/* Observable Disproof Condition */}
              <div className="notice falsifier">
                <p className="eyebrow">Observable Disproof Condition</p>
                <p style={{ margin: "6px 0 0", fontSize: 14, color: "var(--ink)" }}>
                  {chaos?.disproof_condition ||
                    "Run a fault simulation to inspect the exact physical telemetry check that would refute this blast-radius model."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Post-Mortem Passport Markdown Preview + Download Band */}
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
              <p className="eyebrow">Step 03 · Post-Mortem Evidence Passport</p>
              <h2 style={{ marginTop: 6 }}>
                <Accent text="Export the *SHA-256 stamped* post-mortem." />
              </h2>
              <p className="lead" style={{ marginTop: 8 }}>
                Generated deterministically from the injected fault, affected-plane telemetry, and
                watchdog containment policy. Hardware validation remains explicitly false.
              </p>
            </div>

            <button
              type="button"
              className="cta"
              data-testid="download-postmortem-btn"
              disabled={!chaos?.postmortem_markdown}
              onClick={handleDownloadPostmortem}
            >
              Download Post-Mortem (.md)
            </button>
          </div>

          <div
            className="sheet"
            data-testid="chaos-postmortem"
            style={{ marginTop: 20, background: "var(--paper)" }}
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
              <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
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
                fontSize: 12.5,
                lineHeight: 1.55,
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
                overflowX: "auto",
                color: "var(--ink)",
              }}
            >
              {chaos?.postmortem_markdown || "Waiting for fault-injection simulation…"}
            </pre>
          </div>
        </div>
      </section>
    </>
  );
}
