"use client";

import { useEffect, useMemo, useState } from "react";
import { Accent, TitleBlock } from "@/components/Chrome";
import { HouseFigure } from "@/components/figures/HouseFigure";
import {
  exportAuditBundle,
  getAuditChain,
  getLabs,
  getReviews,
  submitReview,
  verifyAuditChain,
  type AuditChainResponse,
  type AuditVerifyResponse,
  type LabItem,
  type MeaningReviewRecord,
  type PlaneId,
  type ReviewDecision,
} from "@/lib/api";

const LAB_PLANES: { id: PlaneId; label: string }[] = [
  { id: "all", label: "All 36 Labs" },
  { id: "llm", label: "Large Model Serving (8)" },
  { id: "slm", label: "Small Model Routing (8)" },
  { id: "fabric", label: "Server Networks (8)" },
  { id: "mech_interp", label: "Model Internals (12)" },
];

const NOT_RUN_BOUNDARIES = [
  {
    gate: "Live Datacenter Chip Measurements",
    status: "NOT_RUN",
    scope: "Zero-GPU analytical math models only; no live chip profiler traces captured.",
    required: "Run on physical datacenter chips under real serving batch profiles.",
  },
  {
    gate: "Live 400 Gbps Server Network Trace",
    status: "NOT_RUN",
    scope: "Transfer crossover and queue delay use analytical switch buffer size and line-rate equations.",
    required: "Capture switch pause signal frames, early queue marking counts, and worst-case direct server memory copy histograms.",
  },
  {
    gate: "Real Traffic Routing Calibration",
    status: "NOT_RUN",
    scope: "Model router quality curves use synthetic prompt difficulty distributions.",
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
  const [exporting, setExporting] = useState(false);
  const [exportFilename, setExportFilename] = useState<string | null>(null);
  const [reviews, setReviews] = useState<MeaningReviewRecord[]>([]);
  const [selectedReceiptId, setSelectedReceiptId] = useState("");
  const [reviewDecision, setReviewDecision] = useState<ReviewDecision>("accept");
  const [reviewerRole, setReviewerRole] = useState("Principal Systems Architect");
  const [reviewNote, setReviewNote] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewStatusMsg, setReviewStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      getLabs("all"),
      getAuditChain(),
      getReviews().catch(() => ({ reviews: [] as MeaningReviewRecord[] })),
    ])
      .then(([labsData, chainData, reviewsData]) => {
        setLabs(labsData.labs || []);
        setChain(chainData);
        setReviews(reviewsData.reviews || []);
        const entries = chainData.entries || [];
        if (entries.length > 0) {
          const latest = entries[entries.length - 1];
          const latestId = String(latest.receipt?.receipt_id || `entry_${latest.index}`);
          setSelectedReceiptId(latestId);
        }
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

  const receiptOptions = useMemo(() => {
    const entries = chain?.entries || [];
    return [...entries]
      .reverse()
      .map((entry) => ({
        id: String(entry.receipt?.receipt_id || `entry_${entry.index}`),
        label: `#${entry.index} · ${String(entry.receipt?.plane || "ledger")} · ${String(
          entry.receipt?.receipt_id || `entry_${entry.index}`
        )}`,
      }));
  }, [chain]);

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

  const handleDownloadBundle = async () => {
    setExporting(true);
    setError(null);
    try {
      const bundle = await exportAuditBundle();
      const stamp = (bundle.exported_at_utc || new Date().toISOString())
        .replace(/[:.]/g, "-")
        .slice(0, 19);
      const filename = `pts-audit-bundle-${stamp}.json`;
      const blob = new Blob([JSON.stringify(bundle, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setExportFilename(filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to export signed audit bundle.");
    } finally {
      setExporting(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReceiptId) return;
    setSubmittingReview(true);
    setReviewStatusMsg(null);
    setError(null);
    try {
      const saved = await submitReview({
        target_receipt_id: selectedReceiptId,
        decision: reviewDecision,
        reviewer_role: reviewerRole.trim() || "Systems Reviewer",
        note: reviewNote.trim() || "Verified deterministic simulation provenance.",
      });
      setReviews((prev) => [saved, ...prev]);
      setReviewNote("");
      setReviewStatusMsg(
        `Recorded ${saved.decision.toUpperCase()} for ${saved.target_receipt_id} (claims_allowed: ${String(
          saved.claims_allowed
        )}).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit meaning review.");
    } finally {
      setSubmittingReview(false);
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
              <p className="eyebrow">Sheet 04 / 09 · Provenance, 36 Labs &amp; Audit Vault</p>
              <h1 style={{ marginTop: 8 }}>
                <Accent text="Inspect the *deterministic labs*, export bundles, and gate claims." />
              </h1>
              <p className="lead">
                Every Zero-GPU lab reproduces one physical or interpretability limit without
                randomness. Below, you can verify or tamper-test the SHA-256 chain, download a
                signed audit bundle, and record an explicit Human Meaning Review decision.
              </p>
            </div>
            <TitleBlock
              sheet="SHEET 04 / 09"
              title="Evidence & Audit Vault"
              rev="REV 8.0"
              date="2026-12"
              status="36 LABS · SHA-256"
              dark
            />
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap" style={{ display: "flex", flexDirection: "column", gap: 36 }}>
          <HouseFigure name="evidence" />
          {error && (
            <div className="notice" style={{ borderColor: "var(--err)", color: "var(--err)" }}>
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
                borderBottom: "1px solid var(--line)",
              }}
            >
              <div>
                <p className="eyebrow">Tamper-Evident Provenance</p>
                <h2 style={{ fontSize: 26, marginTop: 4 }}>SHA-256 Hash-Chained Audit Ledger</h2>
                <p style={{ margin: "6px 0 0", color: "var(--mute)", fontSize: 14 }}>
                  Entries recorded:{" "}
                  <strong className="num" data-testid="audit-entry-count">
                    {chain?.entries?.length ?? 0}
                  </strong>{" "}
                  · Head hash:{" "}
                  <code style={{ fontSize: 14 }}>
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
                <button
                  type="button"
                  className="cta ghost"
                  disabled={exporting}
                  data-testid="download-bundle-btn"
                  onClick={() => void handleDownloadBundle()}
                >
                  {exporting ? "Exporting Bundle…" : "Download Signed Audit Bundle (.json)"}
                </button>
              </div>
            </div>

            <div
              className="mono"
              style={{
                marginTop: 12,
                padding: "10px 12px",
                borderRadius: 6,
                background: "var(--card)",
                border: "1px solid var(--line)",
                fontSize: 14,
                color: "var(--mute)",
                wordBreak: "break-word",
              }}
            >
              Offline verification:{" "}
              <code style={{ color: "var(--ink)" }}>
                python3 scripts/verify_receipts.py --bundle{" "}
                {exportFilename || "pts-audit-bundle.json"}
              </code>
              {exportFilename && (
                <span style={{ color: "var(--ink)", marginLeft: 8 }}>
                  (Downloaded {exportFilename})
                </span>
              )}
            </div>

            {verifyRes && (
              <div
                style={{
                  marginTop: 16,
                  padding: "14px 16px",
                  borderRadius: 6,
                  border: `1.5px solid ${verifyRes.valid ? "var(--ink)" : "var(--err)"}`,
                  background: verifyRes.valid ? "var(--sand)" : "var(--err-wash)",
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
                  <span style={{ fontSize: 14, color: "var(--ink)" }}>{verifyRes.reason}</span>
                </div>
                <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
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
                      <td className="mono" style={{ fontSize: 14 }}>
                        {String(entry.receipt?.receipt_id || "—")}
                      </td>
                      <td className="mono" style={{ fontSize: 14 }}>
                        {entry.entry_hash.slice(0, 20)}…
                      </td>
                      <td className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                        {entry.prev_hash.slice(0, 14)}…
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Human Meaning Review Gate */}
          <div className="sheet" data-testid="meaning-review-panel">
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 12,
                paddingBottom: 14,
                borderBottom: "1px solid var(--line)",
              }}
            >
              <div>
                <p className="eyebrow">Human Meaning Review Gate</p>
                <h2 style={{ fontSize: 26, marginTop: 4 }}>
                  Accept / Revise / Reject Audit Sign-Off
                </h2>
                <p style={{ margin: "6px 0 0", color: "var(--mute)", fontSize: 14 }}>
                  All drafts hold <code>claims_allowed: false</code> until a human reviewer records
                  an explicit meaning review decision against a pinned receipt.
                </p>
              </div>
              <span className="badge">
                Recorded reviews: <strong className="num">{reviews.length}</strong>
              </span>
            </div>

            <form
              onSubmit={(e) => void handleSubmitReview(e)}
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 14,
                marginTop: 16,
                alignItems: "end",
              }}
            >
              <div>
                <label
                  htmlFor="review-receipt-select"
                  className="mono"
                  style={{ fontSize: 14, color: "var(--mute)", display: "block", marginBottom: 4 }}
                >
                  Target Receipt
                </label>
                <select
                  id="review-receipt-select"
                  value={selectedReceiptId}
                  onChange={(e) => setSelectedReceiptId(e.target.value)}
                >
                  {receiptOptions.length === 0 ? (
                    <option value="">No receipts available</option>
                  ) : (
                    receiptOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="review-decision-select"
                  className="mono"
                  style={{ fontSize: 14, color: "var(--mute)", display: "block", marginBottom: 4 }}
                >
                  Decision
                </label>
                <select
                  id="review-decision-select"
                  value={reviewDecision}
                  onChange={(e) => setReviewDecision(e.target.value as ReviewDecision)}
                >
                  <option value="accept">accept (Approve meaning &amp; claims)</option>
                  <option value="revise">revise (Needs clarification)</option>
                  <option value="reject">reject (Fails first-principles check)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="review-role-input"
                  className="mono"
                  style={{ fontSize: 14, color: "var(--mute)", display: "block", marginBottom: 4 }}
                >
                  Reviewer Role
                </label>
                <input
                  id="review-role-input"
                  type="text"
                  value={reviewerRole}
                  onChange={(e) => setReviewerRole(e.target.value)}
                  placeholder="Principal Systems Architect"
                />
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <label
                  htmlFor="review-note-input"
                  className="mono"
                  style={{ fontSize: 14, color: "var(--mute)", display: "block", marginBottom: 4 }}
                >
                  Reviewer Note
                </label>
                <input
                  id="review-note-input"
                  type="text"
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="Short rationale explaining why this receipt is accepted, revised, or rejected..."
                />
              </div>

              <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <button
                  type="submit"
                  className="cta"
                  disabled={submittingReview || !selectedReceiptId}
                  data-testid="submit-review-btn"
                >
                  {submittingReview ? "Recording Decision…" : "Submit Meaning Review"}
                </button>
                {reviewStatusMsg && (
                  <span className="mono" style={{ fontSize: 14, color: "var(--ink)" }}>
                    {reviewStatusMsg}
                  </span>
                )}
              </div>
            </form>

            <div className="tbl-wrap" style={{ marginTop: 18 }}>
              <table>
                <thead>
                  <tr>
                    <th>Receipt</th>
                    <th>Decision</th>
                    <th>Claims Allowed</th>
                    <th>Reviewer Role</th>
                    <th>Note</th>
                    <th>Timestamp (UTC)</th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ color: "var(--mute)", fontSize: 14 }}>
                        No human meaning reviews recorded yet. Submit a decision above to append to
                        the review audit trail.
                      </td>
                    </tr>
                  ) : (
                    reviews.map((rev) => (
                      <tr key={rev.id}>
                        <td className="mono" style={{ fontSize: 14 }}>
                          {rev.target_receipt_id}
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              rev.decision === "accept"
                                ? "ok"
                                : rev.decision === "revise"
                                  ? "warn"
                                  : "err"
                            }`}
                          >
                            {rev.decision.toUpperCase()}
                          </span>
                        </td>
                        <td className="mono" style={{ fontSize: 14 }}>
                          {String(rev.claims_allowed)}
                        </td>
                        <td>{rev.reviewer_role}</td>
                        <td>{rev.note}</td>
                        <td className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                          {rev.created_at_utc}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 36 Verified Zero-GPU Labs */}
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
                <h2 style={{ marginTop: 4 }}>36 Verified Systems Labs</h2>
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
              <p className="mono">Loading 36 Zero-GPU labs…</p>
            ) : (
              <div className="grid g3" data-testid="labs-grid">
                {filteredLabs.map((lab) => (
                  <article key={lab.lab_id} className="card" data-testid="lab-card">
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                      <span className="badge">{lab.plane_label}</span>
                      <span className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                        {lab.lab_id}
                      </span>
                    </div>
                    <h3 style={{ fontSize: 19 }}>{lab.topic}</h3>
                    <span className="badge" style={{ alignSelf: "flex-start" }}>
                      Limit: {lab.fundamental_limit}
                    </span>

                    <div
                      style={{
                        background: "var(--card)",
                        border: "1px solid var(--line)",
                        borderRadius: 4,
                        padding: "8px 10px",
                        fontFamily: "JetBrains Mono, monospace",
                        fontSize: 14,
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
                            <span style={{ color: "var(--mute)" }}>{k}:</span>
                            <strong className="num" style={{ color: "var(--ink)" }}>
                              {formatMetricValue(v)}
                            </strong>
                          </div>
                        ))}
                    </div>

                    <p style={{ fontSize: 14, color: "var(--ink)", marginTop: "auto" }}>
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
