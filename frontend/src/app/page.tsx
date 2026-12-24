"use client";

import Link from "next/link";
import { useState } from "react";
import { Accent, TitleBlock } from "@/components/Chrome";
import { PromptToSiliconDiagram } from "@/components/PromptToSiliconDiagram";
import { HouseFigure } from "@/components/figures/HouseFigure";
import { runSandboxPreset, type SandboxRunResponse } from "@/lib/api";

const SANDBOX_BUTTONS = [
  {
    id: "cut_serving_bill",
    title: "Cut AI Serving Bill by 70%",
    subtitle: "Route 75% of easy prompts to a 4-bit small model and measure blended cost.",
    tag: "Cost & Routing",
  },
  {
    id: "catch_safety_bypass",
    title: "Catch a Silent Safety Bypass",
    subtitle: "Measure how 150 training steps rotate a concept 92.4° and blind a fixed detector.",
    tag: "Model Safety",
  },
  {
    id: "keep_robot_under_100ms",
    title: "Keep a Robot Under 100 ms",
    subtitle: "Drop the training-only vision helper at serving time to plan each step in 68 ms.",
    tag: "Edge Robotics",
  },
] as const;

const INVARIANTS = [
  {
    code: "Rule 01",
    title: "Simulation is not live hardware",
    body: "Every calculator here runs exact equations on a CPU. These numbers show physical speed and memory limits, never live chip or switch readings.",
  },
  {
    code: "Rule 02",
    title: "Every run gets a SHA-256 tamper seal",
    body: "Each run hashes its exact inputs and outputs into an append-only log. Changing one byte anywhere breaks the verification check.",
  },
  {
    code: "Rule 03",
    title: "Every model states what proves it wrong",
    body: "Each calculation names a live measurement that would disprove it. When real chip counters or packet logs disagree, the equation yields.",
  },
];

const UNMEASURED_GAPS = [
  {
    tag: "NOT RUN · LIVE CHIPS",
    title: "Live GPU Chip Counters",
    body: "Actual chip memory bytes moved, math-unit load, and real wait between each output word have not been recorded on physical GPUs yet.",
    gate: "Required before sizing production servers.",
  },
  {
    tag: "NOT RUN · LIVE NETWORK",
    title: "Live Network Switch Packet Logs",
    body: "Switch pause signals, congestion marks, and slow direct chip-to-chip memory transfers remain unmeasured on physical network switches.",
    gate: "Required before sizing shared memory across servers.",
  },
  {
    tag: "NOT RUN · HUMAN REVIEW",
    title: "Independent Human Review",
    body: "Automated checks verify the math and file formats, but a human engineer must review the meaning before any claim is unlocked.",
    gate: "Claims stay locked until human sign-off.",
  },
];

export default function Sheet01OverviewPage() {
  const [sandboxLoadingId, setSandboxLoadingId] = useState<string | null>(null);
  const [sandboxResult, setSandboxResult] = useState<SandboxRunResponse | null>(null);
  const [sandboxError, setSandboxError] = useState<string | null>(null);

  const handleRunPreset = async (presetId: string) => {
    setSandboxLoadingId(presetId);
    setSandboxError(null);
    try {
      const res = await runSandboxPreset(presetId);
      setSandboxResult(res);
    } catch (err: unknown) {
      setSandboxError(err instanceof Error ? err.message : String(err));
    } finally {
      setSandboxLoadingId(null);
    }
  };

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
              <p className="eyebrow">Sheet 01 / 11 · System Overview</p>
              <h1 style={{ marginTop: 10 }}>
                <Accent text="Trace one prompt from *network cable to chip memory*, with every limit shown." />
              </h1>
              <p className="lead">
                One AI answer hits five physical limits before the first word appears: network
                queues, model routing, prompt-reading contention, chip-to-chip memory copies, and
                chip memory speed. Inside the model, safety detectors also face math limits. This
                tool models every layer in plain language and seals each run with a SHA-256 receipt.
              </p>

              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
                <Link href="/decision" className="cta rust" prefetch={false}>
                  Open Pre-Flight Release Check
                </Link>
                <Link href="/chaos" className="cta" prefetch={false}>
                  Open Fault &amp; Failure Impact Check
                </Link>
                <Link href="/pipeline" className="cta ghost" prefetch={false}>
                  Open Full Latency Pipeline
                </Link>
                <Link href="/mech-interp" className="cta ghost" prefetch={false}>
                  Inside-the-Model Safety Check
                </Link>
                <Link href="/optimizer" className="cta ghost" prefetch={false}>
                  Compare Speed vs. Cost Trade-Offs
                </Link>
                <Link href="/rollout" className="cta ghost" prefetch={false}>
                  Staged Rollout &amp; Auto-Rollback
                </Link>
                <Link href="/bench" className="cta ghost" prefetch={false}>
                  Open 5-Layer Calculator
                </Link>
                <Link href="/sota" className="cta ghost" prefetch={false}>
                  Browse 144 Research Topics
                </Link>
              </div>
            </div>

            <TitleBlock
              sheet="SHEET 01 / 11"
              title="Prompt-to-Silicon OS"
              rev="REV 10.0"
              date="2026-12"
              status="CPU EQUATIONS"
              dark
            />
          </div>

          {/* 3 KPI Tiles */}
          <div className="grid g3" style={{ marginTop: 36 }}>
            <div className="kpi-card">
              <p className="eyebrow">144 Research Topics</p>
              <div className="kpi-val num">144</div>
              <p className="kpi-sub">
                Topics across 36 core engineering questions covering large models, small models,
                networks, and model safety.
              </p>
            </div>
            <div className="kpi-card">
              <p className="eyebrow">36 Reproducible Labs</p>
              <div className="kpi-val num">36</div>
              <p className="kpi-sub">
                Deterministic Python scripts verifying memory-speed ceilings, model routing,
                network queues, and safety checks.
              </p>
            </div>
            <div className="kpi-card">
              <p className="eyebrow">6 System &amp; Safety Layers</p>
              <div className="kpi-val num">6</div>
              <p className="kpi-sub">
                Large-model serving, small-model routing, server networks, 3D scene memory, driving
                planners, and model safety.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Try in 10 Seconds — Interactive Community Sandbox */}
      <section className="band band-sand" data-testid="community-sandbox-section">
        <div className="wrap">
          <p className="eyebrow">Try in 10 Seconds · Interactive Community Sandbox</p>
          <h2 style={{ marginTop: 6 }}>
            <Accent text="Run one live check and stamp a *shareable SHA-256 receipt*." />
          </h2>
          <p className="lead">
            Click any scenario below to run a repeatable CPU calculation against the live backend,
            see the plain-English verdict and numbers, and open a tamper-evident receipt link.
          </p>

          <div className="grid g3" style={{ marginTop: 22 }}>
            {SANDBOX_BUTTONS.map((btn) => {
              const isLoading = sandboxLoadingId === btn.id;
              const isSelected = sandboxResult?.preset_id === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  data-testid={`sandbox-btn-${btn.id}`}
                  onClick={() => handleRunPreset(btn.id)}
                  disabled={sandboxLoadingId !== null}
                  className="card"
                  style={{
                    textAlign: "left",
                    cursor: sandboxLoadingId !== null ? "wait" : "pointer",
                    border: isSelected ? "2px solid var(--err)" : undefined,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: 10,
                  }}
                >
                  <div>
                    <p className="eyebrow">{btn.tag}</p>
                    <h3 className="always" style={{ marginTop: 6 }}>
                      {btn.title}
                    </h3>
                    <p style={{ marginTop: 8, fontSize: 14, color: "var(--mute)" }}>{btn.subtitle}</p>
                  </div>
                  <span
                    className="mono"
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: "var(--ink)",
                    }}
                  >
                    {isLoading ? "Running live calculation..." : "Run 1-Click Check →"}
                  </span>
                </button>
              );
            })}
          </div>

          {sandboxError && (
            <div
              className="card"
              style={{ marginTop: 18, borderLeft: "4px solid var(--err)" }}
              data-testid="sandbox-error"
            >
              <p className="eyebrow" style={{ color: "var(--err)" }}>
                Sandbox Request Error
              </p>
              <p style={{ marginTop: 6, fontSize: 14 }}>{sandboxError}</p>
            </div>
          )}

          {sandboxResult && (
            <div
              className="card"
              style={{ marginTop: 20, borderLeft: "4px solid var(--ink)", background: "var(--card)" }}
              data-testid="sandbox-result-panel"
            >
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
                  <p className="eyebrow">{sandboxResult.title}</p>
                  <p
                    className="mono"
                    style={{ marginTop: 4, fontSize: 14, fontWeight: 600, color: "var(--ink)" }}
                    data-testid="sandbox-verdict"
                  >
                    VERDICT: {sandboxResult.verdict}
                  </p>
                </div>
                <Link
                  href={sandboxResult.receipt_url}
                  className="cta rust"
                  prefetch={false}
                  data-testid="sandbox-receipt-link"
                >
                  Open Shareable Receipt →
                </Link>
              </div>

              <p style={{ marginTop: 12, fontSize: 16, lineHeight: 1.5, color: "var(--ink)" }}>
                {sandboxResult.plain_summary}
              </p>

              <div className="grid g3" style={{ marginTop: 16 }}>
                {Object.entries(sandboxResult.key_metrics).map(([k, v]) => (
                  <div
                    key={k}
                    style={{
                      padding: "10px 12px",
                      border: "1px solid var(--line)",
                      borderRadius: 4,
                      background: "var(--card)",
                    }}
                  >
                    <div className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                      {k.replace(/_/g, " ")}
                    </div>
                    <div className="mono num" style={{ fontSize: 16, fontWeight: 600, marginTop: 4 }}>
                      {String(v)}
                    </div>
                  </div>
                ))}
              </div>

              <p
                className="mono"
                style={{ marginTop: 14, fontSize: 14, color: "var(--mute)", wordBreak: "break-all" }}
                data-testid="sandbox-entry-hash"
              >
                SHA-256 Receipt: {sandboxResult.entry_hash} · hardware_validated: false ·
                claims_allowed: false
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Interactive Exploded / Assembled Architectural Sheet */}
      <section className="band">
        <div className="wrap">
          <PromptToSiliconDiagram />
          <HouseFigure name="home" />
        </div>
      </section>

      {/* Core Rules Band */}
      <section className="band band-sand">
        <div className="wrap">
          <p className="eyebrow">Core Rules</p>
          <h2 style={{ marginTop: 6 }}>
            <Accent text="Three rules that hold on *every page*." />
          </h2>
          <div className="grid g3" style={{ marginTop: 24 }}>
            {INVARIANTS.map((inv) => (
              <article key={inv.code} className="card">
                <p className="eyebrow">{inv.code}</p>
                <h3 className="always">{inv.title}</h3>
                <p>{inv.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Bespoke 2.5D Architectural Plates Band */}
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
              <p className="eyebrow">Bespoke 2.5D Architectural Plates</p>
              <h2 style={{ marginTop: 6 }}>
                <Accent text="From physical hardware layers to *locked production*." />
              </h2>
              <p className="lead">
                Custom coffee-cream-espresso 2.5D plates illustrating the six coupled layers,
                the private production security boundary, and the five-check release loop.
              </p>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Link href="/whitepaper" className="cta" prefetch={false}>
                Read Platform Whitepaper
              </Link>
              <Link href="/deck" className="cta ghost" prefetch={false}>
                Open 10-Slide Deck
              </Link>
            </div>
          </div>

          <div className="grid g3" style={{ marginTop: 22 }}>
            <figure className="sheet" style={{ margin: 0 }}>
              <img
                src="/assets/pts_six_layer_stack_25d.jpg"
                alt="2.5D architectural plate of the six connected physical AI computing layers"
                style={{ width: "100%", height: "auto", display: "block", borderRadius: 2 }}
              />
              <figcaption className="figfoot">
                <p className="cap">
                  <strong>Plate 01 · Six Physical Layers:</strong> Chip memory, routing switch,
                  server network rack, 3D cameras, robot vision controller, and safety console.
                </p>
                <span className="hk-pill hk-label" data-hk-label>Illustrative</span>
              </figcaption>
            </figure>
            <figure className="sheet" style={{ margin: 0 }}>
              <img
                src="/assets/pts_prod_security_arch_25d.jpg"
                alt="2.5D architectural plate of the locked-down production deployment boundary"
                style={{ width: "100%", height: "auto", display: "block", borderRadius: 2 }}
              />
              <figcaption className="figfoot">
                <p className="cap">
                  <strong>Plate 02 · Production Security Boundary:</strong> Non-root proxy gateway
                  separating browser traffic from the token-locked private server and hash ledger.
                </p>
                <span className="hk-pill hk-label" data-hk-label>Illustrative</span>
              </figcaption>
            </figure>
            <figure className="sheet" style={{ margin: 0 }}>
              <img
                src="/assets/pts_preflight_rollback_25d.jpg"
                alt="2.5D architectural plate of five pre-flight checks feeding staged rollout and automatic rollback"
                style={{ width: "100%", height: "auto", display: "block", borderRadius: 2 }}
              />
              <figcaption className="figfoot">
                <p className="cap">
                  <strong>Plate 03 · Pre-Flight &amp; Rollback Loop:</strong> Five verification
                  checks gate 0% → 5% → 25% → 100% rollout with automatic revert on breach.
                </p>
                <span className="hk-pill hk-label" data-hk-label>Illustrative</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Unmeasured Live-Hardware Gaps Band */}
      <section className="band">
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
              <p className="eyebrow">Unmeasured Live-Hardware Gaps</p>
              <h2 style={{ marginTop: 6 }}>
                <Accent text="What this local calculator *cannot* prove yet." />
              </h2>
              <p className="lead">
                Hatched cards mark real-world measurements that require physical GPUs, network
                switches, or human sign-off. We list them openly so equations are never mistaken
                for live cluster measurements.
              </p>
            </div>
            <Link href="/evidence" className="cta ghost" prefetch={false}>
              Inspect Evidence &amp; Audit Log
            </Link>
          </div>

          <div className="grid g3" style={{ marginTop: 24 }}>
            {UNMEASURED_GAPS.map((g) => (
              <article key={g.title} className="ghostcard">
                <span className="ghosttag">{g.tag}</span>
                <h3>{g.title}</h3>
                <p style={{ fontSize: 14 }}>{g.body}</p>
                <p className="mono" style={{ fontSize: 14, color: "var(--mute)" }}>
                  Requirement: {g.gate}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
