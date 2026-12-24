"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Accent, TitleBlock } from "@/components/Chrome";
import { fetchReceiptByHash, type ShareableReceiptResponse } from "@/lib/api";

export default function ShareableReceiptPage() {
  const params = useParams<{ hash: string }>();
  const hash = typeof params?.hash === "string" ? params.hash : "";

  const [data, setData] = useState<ShareableReceiptResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!hash) {
      setLoading(false);
      setNotFound(true);
      return;
    }
    let active = true;
    setLoading(true);
    setNotFound(false);
    setErrorMsg(null);

    fetchReceiptByHash(hash)
      .then((res) => {
        if (!active) return;
        setData(res);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("404")) {
          setNotFound(true);
        } else {
          setErrorMsg(msg);
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [hash]);

  const handleCopyLink = async () => {
    try {
      const url = typeof window !== "undefined" ? window.location.href : `/receipts/${hash}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadJson = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `receipt_${data.entry_hash.slice(0, 12)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const statusLabel = loading
    ? "CHECKING CHAIN"
    : notFound || !data
      ? "NOT FOUND"
      : data.chain_intact
        ? "INTACT CHAIN"
        : "CHAIN BROKEN";

  const statusColor =
    statusLabel === "INTACT CHAIN"
      ? "var(--ink)"
      : statusLabel === "CHECKING CHAIN"
        ? "var(--mute)"
        : "var(--err)";

  const receipt = data?.receipt;
  const inputHash =
    typeof receipt?.input_sha256 === "string"
      ? receipt.input_sha256
      : "—";
  const outputHash =
    typeof receipt?.output_sha256 === "string"
      ? receipt.output_sha256
      : "—";
  const receiptId =
    typeof receipt?.receipt_id === "string"
      ? receipt.receipt_id
      : "—";
  const planeName =
    typeof receipt?.plane === "string"
      ? receipt.plane
      : "—";

  return (
    <>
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
              <p className="eyebrow">Shareable Verification Receipt</p>
              <h1 style={{ marginTop: 10 }}>
                <Accent text="Tamper-evident *SHA-256 calculation receipt*." />
              </h1>
              <p className="lead">
                This read-only record pins the exact inputs, outputs, timestamp, and hash-chain
                link for one repeatable CPU run. Anyone with this link can inspect the record or
                download the signed JSON file.
              </p>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 10,
                  marginTop: 20,
                }}
              >
                <span
                  data-testid="receipt-chain-status"
                  className="mono"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    padding: "6px 12px",
                    borderRadius: 4,
                    fontSize: 14,
                    fontWeight: 600,
                    letterSpacing: "0.06em",
                    background: statusColor,
                    color: "var(--card)",
                  }}
                >
                  {statusLabel}
                </span>
                <span
                  className="mono"
                  style={{
                    fontSize: 14,
                    color: "var(--peach)",
                    wordBreak: "break-all",
                  }}
                >
                  hash: {hash || "—"}
                </span>
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 20 }}>
                <button
                  type="button"
                  className="cta rust"
                  onClick={handleCopyLink}
                  data-testid="receipt-copy-link-btn"
                >
                  {copied ? "Link Copied" : "Copy Shareable Link"}
                </button>
                <button
                  type="button"
                  className="cta"
                  onClick={handleDownloadJson}
                  disabled={!data}
                  data-testid="receipt-download-json-btn"
                >
                  Download JSON Receipt
                </button>
                <button
                  type="button"
                  className="cta ghost"
                  onClick={handlePrint}
                  data-testid="receipt-print-btn"
                >
                  Print / Save PDF
                </button>
                <Link href="/" className="cta ghost" prefetch={false}>
                  Back to Overview
                </Link>
              </div>
            </div>

            <TitleBlock
              sheet="RECEIPT RECORD"
              title={receiptId !== "—" ? receiptId : "SHA-256 Receipt"}
              rev="READ-ONLY"
              date="2026-12"
              status={statusLabel}
              dark
            />
          </div>
        </div>
      </section>

      {/* Explicit Honesty Banner */}
      <section className="band-tight band-sand">
        <div className="wrap">
          <div
            data-testid="receipt-honesty-banner"
            className="card"
            style={{
              borderLeft: "4px solid var(--err)",
              background: "var(--card)",
            }}
          >
            <p className="eyebrow" style={{ color: "var(--err)" }}>
              Evidence Boundary · Draft Record
            </p>
            <p style={{ margin: "8px 0 0", fontSize: 15, color: "var(--ink)" }}>
              <strong>hardware_validated: false</strong> · <strong>claims_allowed: false</strong> ·{" "}
              <strong>review_status: draft_awaiting_meaning_review</strong>. This receipt records a
              repeatable CPU math calculation. It is not a live hardware cluster measurement and
              does not unlock production claims without independent human review.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="band">
        <div className="wrap">
          {loading && (
            <div className="card">
              <p className="eyebrow">Loading</p>
              <p style={{ marginTop: 8 }}>Looking up SHA-256 entry in the append-only ledger...</p>
            </div>
          )}

          {!loading && notFound && (
            <div className="card" data-testid="receipt-not-found">
              <p className="eyebrow" style={{ color: "var(--err)" }}>
                404 · Not Found
              </p>
              <h2 style={{ marginTop: 8 }}>Receipt hash was not found in this ledger.</h2>
              <p style={{ marginTop: 10 }}>
                Check that the full SHA-256 hash or unique 8+ character prefix is correct, or run a
                1-click example on the overview page to stamp a fresh receipt.
              </p>
              <div style={{ marginTop: 18 }}>
                <Link href="/" className="cta" prefetch={false}>
                  Run a 1-Click Sandbox Example
                </Link>
              </div>
            </div>
          )}

          {!loading && errorMsg && (
            <div className="card">
              <p className="eyebrow" style={{ color: "var(--err)" }}>
                Error
              </p>
              <p style={{ marginTop: 8 }}>{errorMsg}</p>
            </div>
          )}

          {!loading && data && (
            <>
              <div className="card" style={{ marginBottom: 24 }}>
                <p className="eyebrow">Plain-English Summary</p>
                <p
                  data-testid="receipt-summary"
                  style={{ marginTop: 10, fontSize: 18, lineHeight: 1.5, color: "var(--ink)" }}
                >
                  {data.summary}
                </p>
              </div>

              <div className="grid g3" style={{ marginBottom: 24 }}>
                <div className="card">
                  <p className="eyebrow">Ledger Entry &amp; Workspace</p>
                  <p className="mono" style={{ marginTop: 8, fontSize: 14 }}>
                    Index: #{data.index}
                  </p>
                  <p className="mono" style={{ marginTop: 4, fontSize: 14 }}>
                    Workspace: {data.workspace_id}
                  </p>
                  <p className="mono" style={{ marginTop: 4, fontSize: 14 }}>
                    Layer: {planeName}
                  </p>
                </div>

                <div className="card">
                  <p className="eyebrow">Timestamp &amp; Receipt ID</p>
                  <p className="mono" style={{ marginTop: 8, fontSize: 14, wordBreak: "break-all" }}>
                    Receipt ID: {receiptId}
                  </p>
                  <p className="mono" style={{ marginTop: 4, fontSize: 14 }}>
                    UTC: {data.created_at_utc}
                  </p>
                  {data.storage_backend && (
                    <p className="mono" style={{ marginTop: 4, fontSize: 14, color: "var(--mute)" }}>
                      Storage: {data.storage_backend.engine}
                    </p>
                  )}
                </div>

                <div className="card">
                  <p className="eyebrow">Cryptographic Seals</p>
                  <p className="mono" style={{ marginTop: 8, fontSize: 14, wordBreak: "break-all" }}>
                    Entry SHA-256: {data.entry_hash}
                  </p>
                  <p className="mono" style={{ marginTop: 4, fontSize: 14, wordBreak: "break-all" }}>
                    Previous Hash: {data.prev_hash}
                  </p>
                </div>
              </div>

              <div className="grid g2" style={{ marginBottom: 24 }}>
                <div className="card">
                  <p className="eyebrow">Input Hash</p>
                  <p className="mono" style={{ marginTop: 8, fontSize: 14, wordBreak: "break-all" }}>
                    {inputHash}
                  </p>
                </div>
                <div className="card">
                  <p className="eyebrow">Output Hash</p>
                  <p className="mono" style={{ marginTop: 8, fontSize: 14, wordBreak: "break-all" }}>
                    {outputHash}
                  </p>
                </div>
              </div>

              <div className="card">
                <p className="eyebrow">Exact Signed Receipt Payload (JSON)</p>
                <pre
                  data-testid="receipt-json-payload"
                  className="mono"
                  style={{
                    marginTop: 12,
                    padding: 16,
                    background: "var(--ink)",
                    color: "var(--card)",
                    borderRadius: 4,
                    fontSize: 14,
                    lineHeight: 1.5,
                    overflowX: "auto",
                    maxHeight: 520,
                  }}
                >
                  {JSON.stringify(data.receipt, null, 2)}
                </pre>
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
