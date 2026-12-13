"use client";

import { useEffect, useMemo, useState } from "react";
import { Accent, TitleBlock } from "@/components/Chrome";
import {
  getAuditChain,
  getLabs,
  verifyAuditChain,
  type AuditChainResponse,
  type AuditVerifyResponse,
  type LabItem,
  type PlaneId,
} from "@/lib/api";

const LAB_PLANES: { id: PlaneId; label: string }[] = [
  { id: "all", label: "All 24 Labs" },
  { id: "llm", label: "LLM Inference (8)" },
  { id: "slm", label: "SLM Serving (8)" },
  { id: "fabric", label: "AI Fabrics (8)" },
];

const NOT_RUN_BOUNDARIES = [
  {
    gate: "Live H100/B200 GPU Telemetry",
    status: "NOT_RUN",
    scope: "Zero-GPU analytical roofline models only; no Nsight Compute or CUPTI traces captured.",
    required: "Run on physical H100 SXM node under production batch profiles.",
  },
  {
    gate: "Live 400GbE RoCEv2 / InfiniBand Trace",
    status: "NOT_RUN",
    scope: "Transfer crossover and queue delay use analytical BDP and line-rate equations.",
    required: "Capture switch PFC pause frames, ECN marks, and p99 RDMA transfer histograms.",
  },
  {
    gate: "Production Prompt Drift Calibration",
    status: "NOT_RUN",
    scope: "RouteLLM quality curves use reference synthetic difficulty distributions.",
    required: "Evaluate router accuracy on blinded real traffic slices with human rubric scoring.",
  },
  {
    gate: "Human Meaning Review Sign-Off",
    status: "NOT_RUN",
    scope: "All packets and simulation outputs hold claims_allowed: false.",
    required: "Independent engineering reviewer completes Accept / Revise / Reject meaning review.",
  },
];

function formatMetricValue(v: unknown): string {
  if (typeof v === "number") {
    return Number.isInteger(v) ? String(v) : v.toFixed(2);
  }
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "string") return v;
  return JSON.stringify(v);
}

export default function Sheet04EvidencePage() {
  const [plane, setPlane] = useState<PlaneId>("all");
  const [labs, setLabs] = useState<LabItem[]>([]);
  const [chain, setChain] = useState<AuditChainResponse | null>(null);
  const [verifyRes, setVerifyRes] = useState<AuditVerifyResponse | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([getLabs("all"), getAuditChain()])
      .then(([labsData, chainData]) => {
        setLabs(labsData.labs || []);
        setChain(chainData);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load evidence vault.");
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredLabs = useMemo(
    () => (plane === "all" ? labs : labs.filter((l) => l.plane === plane)),
    [labs, plane]
  );

  const handleVerifyIntact = async () => {
    setVerifying(true);
    try {
      const res = await verifyAuditChain({});
      setVerifyRes(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification request failed.");
    } finally {
      setVerifying(false);
    }
  };

  const handleSimulateTamper = async () => {
    setVerifying(true);
    try {
      const targetIndex = chain && chain.entries.length > 1 ? 1 : 0;
      const res = await verifyAuditChain({ tamper_index: targetIndex });
      setVerifyRes(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tamper test request failed.");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <>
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
            <div style={{ maxWidth: 720 }}>
              <p className="eyebrow">Sheet 04 / 05 · Provenance, 24 Labs &amp; Audit Vault</p>
              <h1 style={{ marginTop: 8 }}>
                <Accent text="Inspect the *deterministic labs* and test the hash chain." />
              </h1>
              <p className="lead">
                Every Zero-GPU lab reproduces one physical limit without randomness. Below the
                labs, the SHA-256 append-only ledger lets you prove intact provenance or trigger a
                1-byte tamper failure live.
              </p>
            </div>
            <TitleBlock
              sheet="SHEET 04 / 05"
              title="Evidence & Audit Vault"
              rev="REV 1.0"
              date="2026-12"
              status="SHA-256 CHAIN"
              dark
            />
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap" style={{ display: "flex", flexDirection: "column", gap: 36 }}>
          {error && (
            <div className="notice" style={{ borderColor: "#a23026", color: "#a23026" }}>
              <strong>Error:</strong> {error}
            </div>
          )}

          {/* Hash-Chained Audit Ledger */}
          <div className="sheet" data-testid="audit-vault">
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 16,
                paddingBottom: 14,
                borderBottom: "1px solid #dccfba",
              }}
            >
              <div>
                <p className="eyebrow">Tamper-Evident Provenance</p>
                <h2 style={{ fontSize: 26, marginTop: 4 }}>SHA-256 Hash-Chained Audit Ledger</h2>
                <p style={{ margin: "6px 0 0", color: "#5e5045", fontSize: 14 }}>
                  Entries recorded:{" "}
                  <strong className="num" data-testid="audit-entry-count">
                    {chain?.entries?.length ?? 0}
                  </strong>{" "}
                  · Head hash:{" "}
                  <code style={{ fontSize: 12 }}>
                    {chain?.head_hash ? `${chain.head_hash.slice(0, 20)}…` : "—"}
                  </code>
                </p>
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="cta"
                  disabled={verifying}
                  data-testid="verify-intact-btn"
                  onClick={() => void handleVerifyIntact()}
                >
                  Verify intact chain
                </button>
                <button
                  type="button"
                  className="cta rust"
                  disabled={verifying}
                  data-testid="simulate-tamper-btn"
                  onClick={() => void handleSimulateTamper()}
                >
                  Simulate 1-byte tamper
                </button>
              </div>
            </div>

            {verifyRes && (
              <div
                style={{
                  marginTop: 16,
                  padding: "14px 16px",
                  borderRadius: 6,
                  border: `1.5px solid ${verifyRes.valid ? "#266541" : "#a23026"}`,
                  background: verifyRes.valid ? "#edf5ef" : "#fbeceb",
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
                data-testid="audit-verify-result"
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <span className={`badge ${verifyRes.valid ? "ok" : "err"}`}>
                    {verifyRes.valid
                      ? "VALID"
                      : `TAMPER DETECTED at entry #${verifyRes.first_broken_index ?? 0}`}
                  </span>
                  <span style={{ fontSize: 14, color: "#211a16" }}>{verifyRes.reason}</span>
                </div>
                <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                  Checked: {verifyRes.checked_count} entries
                </span>
              </div>
            )}

            <div className="tbl-wrap" style={{ marginTop: 16 }}>
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Plane</th>
                    <th>Receipt ID</th>
                    <th>Entry Hash (SHA-256)</th>
                    <th>Prev Hash</th>
                  </tr>
                </thead>
                <tbody>
                  {(chain?.entries || []).slice(-10).map((entry) => (
                    <tr key={entry.index}>
                      <td className="mono num">#{entry.index}</td>
                      <td>
                        <span className="badge">{String(entry.receipt?.plane || "—")}</span>
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {String(entry.receipt?.receipt_id || "—")}
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {entry.entry_hash.slice(0, 20)}…
                      </td>
                      <td className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                        {entry.prev_hash.slice(0, 14)}…
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 24 Verified Zero-GPU Labs */}
          <div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 14,
                marginBottom: 18,
              }}
            >
              <div>
                <p className="eyebrow">Deterministic Zero-GPU Labs</p>
                <h2 style={{ marginTop: 4 }}>24 Verified Systems Labs</h2>
              </div>
              <div className="seg" role="group" aria-label="Filter labs by plane">
                {LAB_PLANES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={plane === p.id}
                    data-testid={`lab-plane-${p.id}`}
                    onClick={() => setPlane(p.id)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <p className="mono">Loading 24 Zero-GPU labs…</p>
            ) : (
              <div className="grid g3" data-testid="labs-grid">
                {filteredLabs.map((lab) => (
                  <article key={lab.lab_id} className="card" data-testid="lab-card">
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                      <span className="badge">{lab.plane_label}</span>
                      <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                        {lab.lab_id}
                      </span>
                    </div>
                    <h3 style={{ fontSize: 19 }}>{lab.topic}</h3>
                    <span className="badge rust" style={{ alignSelf: "flex-start" }}>
                      Limit: {lab.fundamental_limit}
                    </span>

                    <div
                      style={{
                        background: "#f4ede1",
                        border: "1px solid #dccfba",
                        borderRadius: 4,
                        padding: "8px 10px",
                        fontFamily: "JetBrains Mono, monospace",
                        fontSize: 12,
                        display: "flex",
                        flexDirection: "column",
                        gap: 4,
                      }}
                    >
                      {Object.entries(lab.metrics || {})
                        .slice(0, 4)
                        .map(([k, v]) => (
                          <div
                            key={k}
                            style={{ display: "flex", justifyContent: "space-between", gap: 8 }}
                          >
                            <span style={{ color: "#5e5045" }}>{k}:</span>
                            <strong className="num" style={{ color: "#211a16" }}>
                              {formatMetricValue(v)}
                            </strong>
                          </div>
                        ))}
                    </div>

                    <p style={{ fontSize: 14, color: "#211a16", marginTop: "auto" }}>
                      {lab.takeaway}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Explicit NOT_RUN Live-Hardware Evidence Boundary Table */}
          <div>
            <p className="eyebrow">Evidence Boundaries</p>
            <h2 style={{ marginTop: 4, marginBottom: 14 }}>
              Live-Hardware Validation Gates (NOT_RUN)
            </h2>
            <div className="tbl-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Validation Gate</th>
                    <th>Status</th>
                    <th>Current Local Scope</th>
                    <th>Required to Close</th>
                  </tr>
                </thead>
                <tbody>
                  {NOT_RUN_BOUNDARIES.map((b) => (
                    <tr key={b.gate}>
                      <td>
                        <strong>{b.gate}</strong>
                      </td>
                      <td>
                        <span className="ghosttag">{b.status}</span>
                      </td>
                      <td>{b.scope}</td>
                      <td>{b.required}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
