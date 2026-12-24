"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Accent, TitleBlock } from "@/components/Chrome";
import {
  createRollout,
  evaluateRollout,
  getRolloutPassport,
  getRollouts,
  rollbackRollout,
  type CreateRolloutRequest,
  type LedgerHeadSummary,
  type ReceiptPayload,
  type RolloutEvaluationSummary,
  type RolloutPassportResponse,
  type RolloutRecord,
  type TelemetrySourceKind,
} from "@/lib/api";

interface StageMeta {
  key: "SHADOW_0PCT" | "CANARY_5PCT" | "CANARY_25PCT" | "FLEET_100PCT";
  pct: string;
  label: string;
  subtitle: string;
}

const CANARY_STAGES: readonly StageMeta[] = [
  {
    key: "SHADOW_0PCT",
    pct: "0%",
    label: "0% Shadow",
    subtitle: "Mirrored traffic · 0 user risk",
  },
  {
    key: "CANARY_5PCT",
    pct: "5%",
    label: "5% Test Slice",
    subtitle: "Single-rack slice · tight wait limit",
  },
  {
    key: "CANARY_25PCT",
    pct: "25%",
    label: "25% Regional",
    subtitle: "Regional pool · memory-copy check",
  },
  {
    key: "FLEET_100PCT",
    pct: "100%",
    label: "100% Fleet",
    subtitle: "Full fleet · steady-state",
  },
];

const DEFAULT_CREATE_FORM: CreateRolloutRequest = {
  name: "Split Prompt/Word Servers + 70% Small Model + 400 Gbps",
  candidate_label: "split prompt/word servers · 70% small model · 4-bit · 400 Gbps",
  baseline_label: "shared servers · 0% small model · 16-bit · 100 Gbps",
  guardrails: {
    max_ttft_ms: 250,
    max_tpot_ms: 35,
    max_error_rate_pct: 1.0,
    max_rdma_drop_pct: 0.1,
  },
};

function stageIndexOf(stage: string): number {
  return CANARY_STAGES.findIndex((s) => s.key === stage);
}

function stageBadgeClass(stage: string, status: string): string {
  if (stage === "ROLLED_BACK" || status === "ROLLED_BACK") return "badge err";
  if (stage === "FLEET_100PCT" || status === "COMPLETED") return "badge ok";
  return "badge rust";
}

function formatLedgerHead(head: LedgerHeadSummary | string | null | undefined): string {
  if (!head) return "—";
  if (typeof head === "string") return head;
  const h = head.entry_hash || "";
  return `#${head.index} · ${h.startsWith("sha256:") ? h : `sha256:${h}`}`;
}

function formatReceiptHash(receipt: ReceiptPayload | null | undefined): string {
  if (!receipt) return "—";
  const raw = receipt.sha256 || receipt.payload_sha256 || receipt.entry_hash || "";
  if (!raw) return "—";
  return raw.startsWith("sha256:") ? raw : `sha256:${raw}`;
}

function formatTimestamp(ts?: string): string {
  if (!ts) return "—";
  return ts.replace("T", " ").replace(/\.\d+Z$/, "Z");
}

function CanaryPipelineSvg({ rollout }: { rollout: RolloutRecord | null }) {
  const isRolledBack =
    rollout?.stage === "ROLLED_BACK" || rollout?.status === "ROLLED_BACK";
  const isCompleted =
    rollout?.status === "COMPLETED" || rollout?.stage === "FLEET_100PCT";
  const activeIdx = rollout ? stageIndexOf(rollout.stage) : -1;

  // If rolled back, find the last non-rollback stage from history for visual context
  const lastStageIdx = useMemo(() => {
    if (!rollout || !isRolledBack) return activeIdx;
    const hist = rollout.history || [];
    for (let i = hist.length - 1; i >= 0; i -= 1) {
      const idx = stageIndexOf(hist[i].from_stage);
      if (idx >= 0) return idx;
    }
    return 0;
  }, [rollout, isRolledBack, activeIdx]);

  const W = 880;
  const H = isRolledBack ? 214 : 168;
  const boxW = 186;
  const boxH = 98;
  const gap = 32;
  const startX = 20;
  const boxY = 36;

  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "1297px" }}><svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-label="4-Stage Staged Test Rollout Pipeline: 0% Shadow, 5% Test Slice, 25% Regional, 100% Fleet"
      data-testid="rollout-stage-svg"
      style={{ display: "block", width: "100%", height: "auto" }}
    >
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

      {/* Top architectural axis label */}
      <text
        x="20"
        y="22"
        fill="var(--mute)"
        fontFamily="JetBrains Mono, monospace"
        fontSize="11"
        letterSpacing="0.8"
      >
        STAGED TEST ROLLOUT PIPELINE · FROZEN WAIT &amp; ERROR LIMITS
      </text>
      <text
        x={W - 20}
        y="22"
        textAnchor="end"
        fill={isRolledBack ? "var(--err)" : isCompleted ? "var(--ink)" : "var(--rust)"}
        fontFamily="JetBrains Mono, monospace"
        fontSize="11"
        fontWeight="500"
      >
        {rollout ? `STATE: ${rollout.stage}` : "NO ACTIVE PLAN"}
      </text>

      {CANARY_STAGES.map((st, idx) => {
        const x = startX + idx * (boxW + gap);
        const cx = x + boxW / 2;

        let stateKind: "completed" | "active" | "failed" | "upcoming" = "upcoming";
        if (rollout) {
          if (isRolledBack) {
            if (idx < lastStageIdx) stateKind = "completed";
            else if (idx === lastStageIdx) stateKind = "failed";
            else stateKind = "upcoming";
          } else if (isCompleted) {
            stateKind = "completed";
          } else if (idx < activeIdx) {
            stateKind = "completed";
          } else if (idx === activeIdx) {
            stateKind = "active";
          }
        }

        const stroke =
          stateKind === "completed"
            ? "var(--ink)"
            : stateKind === "active"
            ? "var(--rust)"
            : stateKind === "failed"
            ? "var(--err)"
            : "var(--line)";
        const fill =
          stateKind === "completed"
            ? "var(--sand)"
            : stateKind === "active"
            ? "var(--rust-wash)"
            : stateKind === "failed"
            ? "var(--err-wash)"
            : "var(--card)";
        const badgeText =
          stateKind === "completed"
            ? "PASSED"
            : stateKind === "active"
            ? "ACTIVE GATE"
            : stateKind === "failed"
            ? "BREACHED"
            : "QUEUED";

        const arrowX1 = x + boxW + 4;
        const arrowX2 = x + boxW + gap - 6;
        const arrowY = boxY + boxH / 2;
        const arrowColor =
          stateKind === "completed" ? "var(--ink)" : stateKind === "failed" ? "var(--err)" : "var(--mute)";

        return (
          <g key={st.key}>
            <rect
              x={x}
              y={boxY}
              width={boxW}
              height={boxH}
              rx="6"
              fill={fill}
              stroke={stroke}
              strokeWidth={stateKind === "active" || stateKind === "failed" ? "2.5" : "1.5"}
            />

            {/* Stage index & status pill */}
            <text
              x={x + 12}
              y={boxY + 20}
              fill={stroke === "var(--line)" ? "var(--mute)" : stroke}
              fontFamily="JetBrains Mono, monospace"
              fontSize="10"
              fontWeight="500"
            >
              {`0${idx + 1} · ${badgeText}`}
            </text>

            {/* Stage title */}
            <text
              x={x + 12}
              y={boxY + 49}
              fill="var(--ink)"
              fontFamily="Source Serif 4, Georgia, serif"
              fontSize="19"
            >
              {st.label}
            </text>

            {/* Stage subtitle */}
            <text
              x={x + 12}
              y={boxY + 70}
              fill="var(--mute)"
              fontFamily="Inter Tight, sans-serif"
              fontSize="11.5"
            >
              {st.subtitle}
            </text>

            {/* Stage key */}
            <text
              x={x + 12}
              y={boxY + 88}
              fill="var(--mute)"
              fontFamily="JetBrains Mono, monospace"
              fontSize="9.5"
            >
              {st.key}
            </text>

            {/* Connecting arrow to next stage */}
            {idx < CANARY_STAGES.length - 1 && (
              <g>
                <line
                  x1={arrowX1}
                  y1={arrowY}
                  x2={arrowX2}
                  y2={arrowY}
                  stroke={arrowColor}
                  strokeWidth="2"
                />
                <polygon
                  points={`${arrowX2 + 4},${arrowY} ${arrowX2 - 4},${arrowY - 5} ${arrowX2 - 4},${arrowY + 5}`}
                  fill={arrowColor}
                />
              </g>
            )}

            {/* Small indicator dot on bottom edge for active */}
            {stateKind === "active" && (
              <circle cx={cx} cy={boxY + boxH} r="4.5" fill="var(--rust)" />
            )}
          </g>
        );
      })}

      {/* Red ROLLED BACK banner when rolled back */}
      {isRolledBack && (
        <g>
          <rect
            x="20"
            y="152"
            width={W - 40}
            height="44"
            rx="5"
            fill="var(--err)"
            stroke="var(--err)"
            strokeWidth="1.5"
          />
          <text
            x={W / 2}
            y="179"
            textAnchor="middle"
            fill="var(--card)"
            fontFamily="JetBrains Mono, monospace"
            fontSize="13"
            fontWeight="500"
            letterSpacing="0.8"
          >
            ROLLED BACK — AUTOMATIC WATCHDOG RESTORED BASELINE TRAFFIC
          </text>
        </g>
      )}
    </svg></div>
  );
}

export default function Sheet08RolloutPage() {
  const [rollouts, setRollouts] = useState<RolloutRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Create form state (prefilled for 1-click creation)
  const [form, setForm] = useState<CreateRolloutRequest>(DEFAULT_CREATE_FORM);

  // Watchdog source kind + manual rollback reason
  const [sourceKind, setSourceKind] = useState<TelemetrySourceKind>("synthetic_replay");
  const [rollbackReason, setRollbackReason] = useState(
    "Operator-initiated safety rollback pending live network card counter verification."
  );

  // Latest receipt, evaluation, and passport state
  const [lastReceipt, setLastReceipt] = useState<ReceiptPayload | null>(null);
  const [lastLedgerHead, setLastLedgerHead] = useState<LedgerHeadSummary | string | null>(null);
  const [lastEvaluation, setLastEvaluation] = useState<RolloutEvaluationSummary | null>(null);
  const [passportData, setPassportData] = useState<RolloutPassportResponse | null>(null);

  const loadRollouts = useCallback(async (preferId?: string) => {
    setLoadingList(true);
    setErrorMsg(null);
    try {
      const res = await getRollouts();
      const list = res.rollouts || [];
      setRollouts(list);
      setSelectedId((prev) => {
        if (preferId && list.some((r) => r.id === preferId)) return preferId;
        if (prev && list.some((r) => r.id === prev)) return prev;
        return list.length > 0 ? list[0].id : null;
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load fleet rollouts.");
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadRollouts();
  }, [loadRollouts]);

  const selectedRollout = useMemo(
    () => rollouts.find((r) => r.id === selectedId) ?? null,
    [rollouts, selectedId]
  );

  const syncUpdatedRollout = useCallback((updated: RolloutRecord) => {
    setRollouts((prev) => {
      const exists = prev.some((r) => r.id === updated.id);
      if (!exists) return [updated, ...prev];
      return prev.map((r) => (r.id === updated.id ? updated : r));
    });
    setSelectedId(updated.id);
  }, []);

  const handleSelectRollout = (id: string) => {
    setSelectedId(id);
    setLastEvaluation(null);
    setPassportData(null);
    setErrorMsg(null);
  };

  const handleCreateRollout = async () => {
    setBusyAction("create");
    setErrorMsg(null);
    setLastEvaluation(null);
    setPassportData(null);
    try {
      const res = await createRollout(form);
      syncUpdatedRollout(res.rollout);
      setLastReceipt(res.receipt);
      setLastLedgerHead(res.ledger_head);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to create staged rollout plan.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleEvaluateHealthy = async () => {
    if (!selectedRollout) return;
    setBusyAction("eval_healthy");
    setErrorMsg(null);
    try {
      const g = selectedRollout.guardrails;
      const res = await evaluateRollout(selectedRollout.id, {
        observed_ttft_ms: Number((g.max_ttft_ms * 0.68).toFixed(1)),
        observed_tpot_ms: Number((g.max_tpot_ms * 0.72).toFixed(1)),
        error_rate_pct: Number((g.max_error_rate_pct * 0.2).toFixed(2)),
        rdma_drop_rate_pct: Number((g.max_rdma_drop_pct * 0.15).toFixed(3)),
        source_kind: sourceKind,
      });
      syncUpdatedRollout(res.rollout);
      setLastEvaluation(res.evaluation);
      setLastReceipt(res.receipt);
      setLastLedgerHead(res.ledger_head);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to evaluate healthy gate.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleEvaluateBreach = async () => {
    if (!selectedRollout) return;
    setBusyAction("eval_breach");
    setErrorMsg(null);
    try {
      const g = selectedRollout.guardrails;
      const res = await evaluateRollout(selectedRollout.id, {
        observed_ttft_ms: Number((g.max_ttft_ms * 1.65).toFixed(1)),
        observed_tpot_ms: Number((g.max_tpot_ms * 1.25).toFixed(1)),
        error_rate_pct: Number(Math.max(1.5, g.max_error_rate_pct * 2.1).toFixed(2)),
        rdma_drop_rate_pct: Number(Math.max(0.45, g.max_rdma_drop_pct * 4.5).toFixed(3)),
        source_kind: sourceKind,
      });
      syncUpdatedRollout(res.rollout);
      setLastEvaluation(res.evaluation);
      setLastReceipt(res.receipt);
      setLastLedgerHead(res.ledger_head);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to evaluate breach gate.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleManualRollback = async () => {
    if (!selectedRollout) return;
    setBusyAction("manual_rollback");
    setErrorMsg(null);
    try {
      const res = await rollbackRollout(selectedRollout.id, {
        reason: rollbackReason.trim() || "Manual emergency rollback triggered from Sheet 08.",
      });
      syncUpdatedRollout(res.rollout);
      setLastEvaluation(null);
      setLastReceipt(res.receipt);
      setLastLedgerHead(res.ledger_head);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to trigger manual rollback.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleLoadPassport = async () => {
    if (!selectedRollout) return;
    setBusyAction("passport");
    setErrorMsg(null);
    try {
      const res = await getRolloutPassport(selectedRollout.id);
      setPassportData(res);
      setLastLedgerHead(res.ledger_head);

      // Also offer a clean client-side .md file download
      if (typeof window !== "undefined" && res.passport_markdown) {
        const blob = new Blob([res.passport_markdown], {
          type: "text/markdown;charset=utf-8",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${res.rollout_id || selectedRollout.id}-evidence-passport.md`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load evidence passport.");
    } finally {
      setBusyAction(null);
    }
  };

  // Derive rollback diagnosis either from live lastEvaluation or the rollout's history
  const rollbackDiagnosis = useMemo(() => {
    if (
      lastEvaluation &&
      (lastEvaluation.action.toUpperCase().includes("ROLLBACK") ||
        (lastEvaluation.breached_invariants && lastEvaluation.breached_invariants.length > 0))
    ) {
      return {
        action: lastEvaluation.action,
        breached_invariants: lastEvaluation.breached_invariants || [],
        follow_up_evidence_task: lastEvaluation.follow_up_evidence_task || "",
        reason: "",
      };
    }
    if (selectedRollout) {
      const hist = selectedRollout.history || [];
      for (let i = hist.length - 1; i >= 0; i -= 1) {
        const entry = hist[i];
        if (
          (entry.breached_invariants && entry.breached_invariants.length > 0) ||
          entry.action?.toUpperCase().includes("ROLLBACK")
        ) {
          return {
            action: entry.action,
            breached_invariants: entry.breached_invariants || [],
            follow_up_evidence_task: entry.follow_up_evidence_task || "",
            reason: entry.reason || "",
          };
        }
      }
    }
    return null;
  }, [lastEvaluation, selectedRollout]);

  const isTerminal =
    selectedRollout?.status === "ROLLED_BACK" ||
    selectedRollout?.stage === "ROLLED_BACK" ||
    selectedRollout?.status === "COMPLETED" ||
    selectedRollout?.stage === "FLEET_100PCT";

  return (
    <>
      {/* Dark-ink Espresso Hero */}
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
              <p className="eyebrow">Sheet 08 / 08 · Staged Rollout &amp; Automatic Watchdog</p>
              <h1 style={{ marginTop: 10 }}>
                <Accent text="Promote across *four staged test steps*, roll back on the first breach." />
              </h1>
              <p className="lead">
                Every winning setup from Sheet 07 enters the fleet through a staged test rollout
                (0% → 5% → 25% → 100%) behind frozen wait and error limits. If observed wait before
                first word, wait between output words, error rate, or server memory copy packet
                drops cross the limit, the watchdog automatically restores baseline traffic and
                stamps a SHA-256 receipt with the next physical evidence task.
              </p>
            </div>

            <TitleBlock
              sheet="SHEET 08 / 08"
              title="Staged Rollout & Watchdog"
              rev="REV 4.0"
              date="2026-12"
              status="ZERO-GPU SIM"
              dark
            />
          </div>

          <div className="grid g3" style={{ marginTop: 32 }}>
            <div className="kpi-card">
              <p className="eyebrow">Tracked Staged Plans</p>
              <div className="kpi-val num">{rollouts.length}</div>
              <p className="kpi-sub">
                Persisted rollout state machines with append-only transition logs.
              </p>
            </div>
            <div className="kpi-card">
              <p className="eyebrow">Selected Plan Stage</p>
              <div className="kpi-val mono" style={{ fontSize: 22, paddingTop: 6 }}>
                {selectedRollout ? selectedRollout.stage : "NONE"}
              </div>
              <p className="kpi-sub">
                {selectedRollout
                  ? `Status: ${selectedRollout.status} · ${selectedRollout.history.length} audit events`
                  : "Create or select a rollout plan below."}
              </p>
            </div>
            <div className="kpi-card">
              <p className="eyebrow">Honesty &amp; Claim Gate</p>
              <div className="kpi-val mono" style={{ fontSize: 22, paddingTop: 6 }}>
                DRAFT_ONLY
              </div>
              <p className="kpi-sub">
                hardware_validated: false · claims_allowed: false until live cluster sign-off.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Visual 4-Stage Staged Rollout Progression SVG Band */}
      <section className="band band-tight">
        <div className="wrap">
          <div className="sheet">
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "baseline",
                gap: 12,
                marginBottom: 14,
              }}
            >
              <div>
                <p className="eyebrow">Staged Test Rollout · 4-Gate State Machine</p>
                <h2 style={{ marginTop: 4, fontSize: "clamp(22px, 2.4vw, 30px)" }}>
                  {selectedRollout ? selectedRollout.name : "Staged Test Rollout Pipeline"}
                </h2>
              </div>
              {selectedRollout && (
                <span
                  className={stageBadgeClass(selectedRollout.stage, selectedRollout.status)}
                  data-testid="rollout-stage-badge"
                >
                  {selectedRollout.stage}
                </span>
              )}
            </div>

            <CanaryPipelineSvg rollout={selectedRollout} />

            <div className="figfoot">
              <p className="cap">
                Green (var(--ink)): passed gate · Rust (var(--rust)): active rollout gate · Red (var(--err)):
                limit breached &amp; automatic rollback to baseline.
              </p>
              <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                0% → 5% → 25% → 100%
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Control Panel: Left (Rollout Plans + Create) / Right (Active Inspector + Watchdog + Passport + History) */}
      <section className="band band-sand">
        <div className="wrap">
          {errorMsg && (
            <div
              className="notice"
              role="alert"
              style={{
                marginBottom: 20,
                borderColor: "var(--err)",
                background: "var(--err-wash)",
                color: "var(--err)",
              }}
            >
              <strong>API Error:</strong> {errorMsg}
            </div>
          )}

          <div className="split-bench">
            {/* LEFT COLUMN: Rollout List + Create New Staged Plan */}
            <div style={{ display: "flex", flexDirection: "column", gap: 20, minWidth: 0 }}>
              {/* Existing Rollouts */}
              <div className="card">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <div>
                    <p className="eyebrow">Active &amp; Historical Plans</p>
                    <h3 style={{ marginTop: 4 }}>Fleet Rollouts</h3>
                  </div>
                  <button
                    type="button"
                    className="toggle"
                    style={{ minHeight: 44, padding: "0 10px", fontSize: 14 }}
                    onClick={() => void loadRollouts(selectedId ?? undefined)}
                    disabled={loadingList}
                  >
                    {loadingList ? "Loading…" : "Refresh"}
                  </button>
                </div>

                {rollouts.length === 0 && !loadingList ? (
                  <p style={{ fontSize: 14 }}>
                    No rollout plans recorded yet. Create a new staged test plan below to start the
                    watchdog.
                  </p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {rollouts.map((r) => {
                      const active = r.id === selectedId;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => handleSelectRollout(r.id)}
                          style={{
                            textAlign: "left",
                            padding: "12px 14px",
                            borderRadius: 6,
                            border: active ? "2px solid var(--rust)" : "1px solid var(--line)",
                            background: active ? "var(--rust-wash)" : "var(--card)",
                            cursor: "pointer",
                            display: "flex",
                            flexDirection: "column",
                            gap: 6,
                            width: "100%",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 8,
                              flexWrap: "wrap",
                            }}
                          >
                            <span
                              style={{
                                fontWeight: 500,
                                fontSize: 14,
                                color: "var(--ink)",
                              }}
                            >
                              {r.name}
                            </span>
                            <span className={stageBadgeClass(r.stage, r.status)}>{r.stage}</span>
                          </div>
                          <span
                            className="mono"
                            style={{ fontSize: 14, color: "var(--mute)", wordBreak: "break-word" }}
                          >
                            {r.id} · {r.candidate_label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Create New Staged Rollout Plan */}
              <div className="card">
                <p className="eyebrow">Stage 00 · New Promotion Plan</p>
                <h3>Create Staged Rollout Plan</h3>
                <p style={{ fontSize: 14 }}>
                  Freeze your wait and error limits once at 0% Shadow. Every promotion gate is
                  checked against these exact limits.
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 4 }}>
                  <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                      Plan Name
                    </span>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    />
                  </label>

                  <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                      Candidate Setup
                    </span>
                    <input
                      type="text"
                      value={form.candidate_label}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, candidate_label: e.target.value }))
                      }
                    />
                  </label>

                  <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                      Baseline Setup
                    </span>
                    <input
                      type="text"
                      value={form.baseline_label}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, baseline_label: e.target.value }))
                      }
                    />
                  </label>

                  <div className="grid g2" style={{ gap: 10 }}>
                    <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                        Max Wait Before First Word (ms)
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={String(form.guardrails.max_ttft_ms)}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            guardrails: {
                              ...f.guardrails,
                              max_ttft_ms: Number(e.target.value) || 0,
                            },
                          }))
                        }
                      />
                    </label>
                    <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                        Max Wait Between Words (ms)
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={String(form.guardrails.max_tpot_ms)}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            guardrails: {
                              ...f.guardrails,
                              max_tpot_ms: Number(e.target.value) || 0,
                            },
                          }))
                        }
                      />
                    </label>
                    <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                        Max Error Rate (%)
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={String(form.guardrails.max_error_rate_pct)}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            guardrails: {
                              ...f.guardrails,
                              max_error_rate_pct: Number(e.target.value) || 0,
                            },
                          }))
                        }
                      />
                    </label>
                    <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                        Max Server Memory Copy Drop (%)
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={String(form.guardrails.max_rdma_drop_pct)}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            guardrails: {
                              ...f.guardrails,
                              max_rdma_drop_pct: Number(e.target.value) || 0,
                            },
                          }))
                        }
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    className="cta rust"
                    data-testid="create-rollout-btn"
                    onClick={() => void handleCreateRollout()}
                    disabled={busyAction !== null}
                    style={{ marginTop: 4, whiteSpace: "normal", textAlign: "center" }}
                  >
                    {busyAction === "create"
                      ? "Creating Staged Plan…"
                      : "Create New Staged Rollout Plan"}
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Active Rollout Control Panel */}
            <div style={{ display: "flex", flexDirection: "column", gap: 20, minWidth: 0 }}>
              {!selectedRollout ? (
                <div className="card">
                  <p className="eyebrow">Watchdog Inspector</p>
                  <h3>Select or create a staged rollout plan</h3>
                  <p>
                    Click <strong>Create New Staged Rollout Plan</strong> on the left to initialize
                    a 0% Shadow test and run the automatic watchdog.
                  </p>
                </div>
              ) : (
                <>
                  {/* Active Plan Header & Frozen Guardrails */}
                  <div className="card">
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: 12,
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <p className="eyebrow">Active Rollout · {selectedRollout.id}</p>
                        <h3 style={{ marginTop: 4 }}>{selectedRollout.name}</h3>
                        <p className="mono" style={{ fontSize: 14, marginTop: 6 }}>
                          Candidate: <strong>{selectedRollout.candidate_label}</strong>
                          <br />
                          Baseline: {selectedRollout.baseline_label}
                        </p>
                      </div>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <span
                          className={stageBadgeClass(
                            selectedRollout.stage,
                            selectedRollout.status
                          )}
                        >
                          {selectedRollout.stage}
                        </span>
                        <span className="badge">{selectedRollout.status}</span>
                      </div>
                    </div>

                    {/* Frozen Guardrails Grid */}
                    <div style={{ marginTop: 8 }}>
                      <p className="eyebrow" style={{ marginBottom: 8 }}>
                        Frozen Wait &amp; Error Limits
                      </p>
                      <div className="grid g4" style={{ gap: 10 }}>
                        <div
                          style={{
                            padding: "10px 12px",
                            borderRadius: 6,
                            background: "var(--card)",
                            border: "1px solid var(--line)",
                          }}
                        >
                          <div className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                            MAX FIRST-WORD WAIT
                          </div>
                          <div className="mono num" style={{ fontSize: 18, fontWeight: 500 }}>
                            {selectedRollout.guardrails.max_ttft_ms} ms
                          </div>
                        </div>
                        <div
                          style={{
                            padding: "10px 12px",
                            borderRadius: 6,
                            background: "var(--card)",
                            border: "1px solid var(--line)",
                          }}
                        >
                          <div className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                            MAX BETWEEN-WORDS WAIT
                          </div>
                          <div className="mono num" style={{ fontSize: 18, fontWeight: 500 }}>
                            {selectedRollout.guardrails.max_tpot_ms} ms
                          </div>
                        </div>
                        <div
                          style={{
                            padding: "10px 12px",
                            borderRadius: 6,
                            background: "var(--card)",
                            border: "1px solid var(--line)",
                          }}
                        >
                          <div className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                            MAX ERROR RATE
                          </div>
                          <div className="mono num" style={{ fontSize: 18, fontWeight: 500 }}>
                            {selectedRollout.guardrails.max_error_rate_pct}%
                          </div>
                        </div>
                        <div
                          style={{
                            padding: "10px 12px",
                            borderRadius: 6,
                            background: "var(--card)",
                            border: "1px solid var(--line)",
                          }}
                        >
                          <div className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                            MAX MEMORY-COPY DROP
                          </div>
                          <div className="mono num" style={{ fontSize: 18, fontWeight: 500 }}>
                            {selectedRollout.guardrails.max_rdma_drop_pct}%
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Watchdog Evaluation Studio */}
                  <div className="card">
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 12,
                      }}
                    >
                      <div>
                        <p className="eyebrow">Automatic Watchdog Gate Evaluator</p>
                        <h3 style={{ marginTop: 4 }}>1-Click Gate Simulation</h3>
                      </div>
                      <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                          Measurement Source
                        </span>
                        <select
                          value={sourceKind}
                          onChange={(e) =>
                            setSourceKind(e.target.value as TelemetrySourceKind)
                          }
                          style={{ width: "auto", minWidth: 165, minHeight: 44 }}
                        >
                          <option value="synthetic_replay">Simulated replay</option>
                          <option value="vllm_trace">Serving log (vLLM)</option>
                          <option value="sglang_trace">Serving log (SGLang)</option>
                          <option value="dcgm_nic_trace">Chip &amp; network card log</option>
                        </select>
                      </label>
                    </div>

                    <p style={{ fontSize: 14 }}>
                      Evaluate the active rollout stage against either a clean measurement window
                      (promotes to the next stage) or a first-word wait + server memory copy drop
                      breach (triggers automatic rollback).
                    </p>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 4 }}>
                      <button
                        type="button"
                        className="cta"
                        data-testid="eval-healthy-btn"
                        disabled={busyAction !== null || isTerminal}
                        onClick={() => void handleEvaluateHealthy()}
                        style={{
                          background: "var(--ink)",
                          borderColor: "var(--ink)",
                          whiteSpace: "normal",
                          textAlign: "center",
                        }}
                      >
                        {busyAction === "eval_healthy"
                          ? "Evaluating Healthy Gate…"
                          : "Evaluate Healthy Gate (Promote)"}
                      </button>

                      <button
                        type="button"
                        className="cta"
                        data-testid="eval-breach-btn"
                        disabled={busyAction !== null || isTerminal}
                        onClick={() => void handleEvaluateBreach()}
                        style={{
                          background: "var(--err)",
                          borderColor: "var(--err)",
                          whiteSpace: "normal",
                          textAlign: "center",
                        }}
                      >
                        {busyAction === "eval_breach"
                          ? "Triggering Auto-Rollback…"
                          : "Evaluate Breach Gate (Auto-Rollback)"}
                      </button>

                      <button
                        type="button"
                        className="cta ghost"
                        data-testid="download-passport-btn"
                        disabled={busyAction !== null}
                        onClick={() => void handleLoadPassport()}
                        style={{ whiteSpace: "normal", textAlign: "center" }}
                      >
                        {busyAction === "passport"
                          ? "Loading Passport…"
                          : "Download Evidence Passport (.md)"}
                      </button>
                    </div>

                    {/* Manual Emergency Rollback row */}
                    {selectedRollout.stage !== "ROLLED_BACK" &&
                      selectedRollout.status !== "ROLLED_BACK" && (
                        <div
                          style={{
                            marginTop: 10,
                            paddingTop: 12,
                            borderTop: "1px solid var(--line)",
                            display: "flex",
                            flexWrap: "wrap",
                            gap: 10,
                            alignItems: "center",
                          }}
                        >
                          <input
                            type="text"
                            aria-label="Manual rollback reason"
                            value={rollbackReason}
                            onChange={(e) => setRollbackReason(e.target.value)}
                            style={{ flex: "1 1 240px", minHeight: 44 }}
                          />
                          <button
                            type="button"
                            className="toggle"
                            disabled={busyAction !== null}
                            onClick={() => void handleManualRollback()}
                            style={{ borderColor: "var(--err)", color: "var(--err)" }}
                          >
                            {busyAction === "manual_rollback"
                              ? "Rolling Back…"
                              : "Manual Rollback"}
                          </button>
                        </div>
                      )}

                    {/* Healthy promotion confirmation */}
                    {lastEvaluation &&
                      !lastEvaluation.action.toUpperCase().includes("ROLLBACK") &&
                      lastEvaluation.breached_invariants.length === 0 && (
                        <div
                          className="notice"
                          style={{
                            marginTop: 8,
                            borderColor: "var(--ink)",
                            background: "var(--sand)",
                          }}
                        >
                          <p className="eyebrow" style={{ color: "var(--ink)" }}>
                            Watchdog Decision · {lastEvaluation.action}
                          </p>
                          <p style={{ margin: "6px 0 0", color: "var(--ink)", fontSize: 14 }}>
                            All four wait and error limits passed. Promoted to{" "}
                            <strong className="mono">{lastEvaluation.next_stage}</strong> (status:{" "}
                            <span className="mono">{lastEvaluation.status}</span>).
                          </p>
                        </div>
                      )}

                    {/* Auto-Rollback Diagnosis Callout */}
                    {rollbackDiagnosis && (
                      <div
                        className="notice falsifier"
                        data-testid="rollback-diagnosis"
                        style={{
                          marginTop: 8,
                          borderColor: "var(--err)",
                          borderLeftWidth: 4,
                          borderLeftColor: "var(--err)",
                          background: "var(--err-wash)",
                        }}
                      >
                        <p className="eyebrow" style={{ color: "var(--err)" }}>
                          Watchdog Rollback Diagnosis · {rollbackDiagnosis.action}
                        </p>

                        {rollbackDiagnosis.breached_invariants.length > 0 && (
                          <div style={{ marginTop: 8 }}>
                            <div
                              className="mono"
                              style={{ fontSize: 14, fontWeight: 500, color: "var(--ink)" }}
                            >
                              Breached Invariants:
                            </div>
                            <ul
                              style={{
                                margin: "6px 0 0",
                                paddingLeft: 20,
                                color: "var(--ink)",
                                fontSize: 14,
                              }}
                            >
                              {rollbackDiagnosis.breached_invariants.map((inv, i) => (
                                <li key={`${inv}-${i}`} className="mono" style={{ fontSize: 14 }}>
                                  {inv}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {rollbackDiagnosis.follow_up_evidence_task && (
                          <p style={{ margin: "10px 0 0", color: "var(--ink)", fontSize: 14 }}>
                            <strong>Follow-Up Evidence Task:</strong>{" "}
                            {rollbackDiagnosis.follow_up_evidence_task}
                          </p>
                        )}

                        {rollbackDiagnosis.reason && (
                          <p style={{ margin: "8px 0 0", color: "var(--ink)", fontSize: 14 }}>
                            <strong>Reason:</strong> {rollbackDiagnosis.reason}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Latest SHA-256 Receipt Box */}
                    {(lastReceipt || selectedRollout.receipt_id) && (
                      <div className="receipt-box" style={{ marginTop: 8 }}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            flexWrap: "wrap",
                            gap: 8,
                          }}
                        >
                          <span>
                            RECEIPT:{" "}
                            <strong data-testid="rollout-receipt-id">
                              {lastReceipt?.receipt_id || selectedRollout.receipt_id || "—"}
                            </strong>
                          </span>
                          <span>LEDGER HEAD: {formatLedgerHead(lastLedgerHead)}</span>
                        </div>
                        {lastReceipt && (
                          <div className="receipt-hash" data-testid="rollout-receipt-sha256">
                            {formatReceiptHash(lastReceipt)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Markdown Evidence Passport Preview */}
                  {passportData && (
                    <div className="card" data-testid="passport-preview">
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <div>
                          <p className="eyebrow">SHA-256 Evidence Passport (.md)</p>
                          <h3 style={{ marginTop: 4 }}>Rollout Passport · {passportData.rollout_id}</h3>
                        </div>
                        <span className="badge warn">
                          hardware_validated: {String(passportData.hardware_validated)} ·
                          claims_allowed: {String(passportData.claims_allowed)}
                        </span>
                      </div>

                      <div className="receipt-box">
                        <div>LEDGER HEAD: {formatLedgerHead(passportData.ledger_head)}</div>
                      </div>

                      <pre
                        className="mono"
                        style={{
                          margin: 0,
                          padding: 14,
                          borderRadius: 6,
                          background: "var(--card)",
                          border: "1px solid var(--line)",
                          fontSize: 14,
                          lineHeight: 1.5,
                          whiteSpace: "pre-wrap",
                          wordBreak: "break-word",
                          maxHeight: 360,
                          overflowY: "auto",
                          color: "var(--ink)",
                        }}
                      >
                        {passportData.passport_markdown}
                      </pre>
                    </div>
                  )}

                  {/* Stage History Audit Table */}
                  <div className="card">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "baseline",
                        gap: 8,
                      }}
                    >
                      <div>
                        <p className="eyebrow">Append-Only Transition Log</p>
                        <h3 style={{ marginTop: 4 }}>Stage History Audit Table</h3>
                      </div>
                      <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                        {selectedRollout.history.length} event
                        {selectedRollout.history.length === 1 ? "" : "s"}
                      </span>
                    </div>

                    <div className="tbl-wrap" data-testid="rollout-history-table">
                      <table>
                        <thead>
                          <tr>
                            <th>Timestamp (UTC)</th>
                            <th>Action</th>
                            <th>Transition</th>
                            <th>Guardrail / Audit Details</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedRollout.history.length === 0 ? (
                            <tr>
                              <td colSpan={4} style={{ color: "var(--mute)" }}>
                                Initialized at {selectedRollout.stage}. No gate evaluations yet.
                              </td>
                            </tr>
                          ) : (
                            selectedRollout.history.map((ev, idx) => (
                              <tr key={`${ev.timestamp_utc}-${idx}`}>
                                <td className="mono" style={{ fontSize: 14, whiteSpace: "nowrap" }}>
                                  {formatTimestamp(ev.timestamp_utc)}
                                </td>
                                <td>
                                  <span
                                    className={
                                      ev.action?.toUpperCase().includes("ROLLBACK")
                                        ? "badge err"
                                        : ev.action?.toUpperCase().includes("PROMOTE")
                                        ? "badge ok"
                                        : "badge"
                                    }
                                  >
                                    {ev.action}
                                  </span>
                                </td>
                                <td className="mono" style={{ fontSize: 14, whiteSpace: "nowrap" }}>
                                  {ev.from_stage} → {ev.to_stage}
                                </td>
                                <td style={{ fontSize: 14 }}>
                                  {ev.breached_invariants && ev.breached_invariants.length > 0 && (
                                    <div style={{ color: "var(--err)", marginBottom: 4 }}>
                                      <strong>Breached:</strong>{" "}
                                      {ev.breached_invariants.join("; ")}
                                    </div>
                                  )}
                                  {ev.follow_up_evidence_task && (
                                    <div style={{ marginBottom: 4 }}>
                                      <strong>Next Task:</strong> {ev.follow_up_evidence_task}
                                    </div>
                                  )}
                                  {ev.reason && <div>{ev.reason}</div>}
                                  {!ev.breached_invariants?.length &&
                                    !ev.follow_up_evidence_task &&
                                    !ev.reason && <span style={{ color: "var(--mute)" }}>—</span>}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
