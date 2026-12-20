import Link from "next/link";
import { Accent, TitleBlock } from "@/components/Chrome";
import { PromptToSiliconDiagram } from "@/components/PromptToSiliconDiagram";

const INVARIANTS = [
  {
    code: "Always · 01",
    title: "Simulation is not silicon",
    body: "Every calculator on this bench runs deterministic Zero-GPU equations. Numbers here expose scaling limits and trade-offs, never live H100 or NIC measurements.",
  },
  {
    code: "Always · 02",
    title: "Every number carries a SHA-256 receipt",
    body: "Each benchmark run hashes its exact inputs and outputs into an append-only ledger. Changing a single byte anywhere breaks the chain check.",
  },
  {
    code: "Always · 03",
    title: "Every answer names what would prove it wrong",
    body: "Every model states an observable disproof test. When live profiler counters or packet traces contradict the equation, the equation yields.",
  },
];

const GHOSTS = [
  {
    tag: "NOT_RUN · LIVE SILICON",
    title: "Live H100/B200 Telemetry",
    body: "Hardware performance counters (HBM3 bytes moved, Tensor Core utilization, and real Time-Per-Output-Token traces) have not been captured on physical GPUs yet.",
    gate: "Required before production capacity commitments.",
  },
  {
    tag: "NOT_RUN · LIVE FABRIC",
    title: "Live 400GbE RoCEv2 NIC Trace",
    body: "Switch Priority Flow Control (PFC) pause frames, Explicit Congestion Notification (ECN) marking rates, and tail RDMA transfer latency remain unmeasured on physical switches.",
    gate: "Required before cross-node KV pool sizing.",
  },
  {
    tag: "NOT_RUN · HUMAN GATE",
    title: "Independent Human Meaning Review",
    body: "Automated validators verify schemas and deterministic math, but human engineering sign-off is required before any claim flag flips from false to true.",
    gate: "Claims remain locked until human review.",
  },
];

export default function Sheet01OverviewPage() {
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
              <p className="eyebrow">Sheet 01 / 11 · Architectural Overview</p>
              <h1 style={{ marginTop: 10 }}>
                <Accent text="Trace one prompt from *wire to silicon*, without hiding the limits." />
              </h1>
              <p className="lead">
                An AI answer crosses five physical bottlenecks before the first token reaches a user:
                network queues, model routing, prefill-decode interference, cross-node Key-Value (KV)
                memory transfer, and GPU High Bandwidth Memory (HBM3) speed — plus mechanistic
                safety monitors inside the weights. This bench models all physical and safety planes
                in plain language and stamps every calculation with a SHA-256 audit receipt.
              </p>

              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
                <Link href="/decision" className="cta rust" prefetch={false}>
                  Open Pre-Flight Decision Gate
                </Link>
                <Link href="/chaos" className="cta" prefetch={false}>
                  Open Chaos War Room
                </Link>
                <Link href="/pipeline" className="cta ghost" prefetch={false}>
                  Open Unified Pipeline
                </Link>
                <Link href="/mech-interp" className="cta ghost" prefetch={false}>
                  Causal Microscope (Mech Interp)
                </Link>
                <Link href="/optimizer" className="cta ghost" prefetch={false}>
                  Explore Pareto Optimizer
                </Link>
                <Link href="/rollout" className="cta ghost" prefetch={false}>
                  Canary Rollout &amp; Watchdog
                </Link>
                <Link href="/bench" className="cta ghost" prefetch={false}>
                  Open 5-Plane Bench
                </Link>
                <Link href="/sota" className="cta ghost" prefetch={false}>
                  Explore 144 SOTA Subtopics
                </Link>
              </div>
            </div>

            <TitleBlock
              sheet="SHEET 01 / 11"
              title="Prompt-to-Silicon OS"
              rev="REV 10.0"
              date="2026-12"
              status="ZERO-GPU SIM"
              dark
            />
          </div>

          {/* 3 KPI Tiles */}
          <div className="grid g3" style={{ marginTop: 36 }}>
            <div className="kpi-card">
              <p className="eyebrow">144 SOTA Subtopics</p>
              <div className="kpi-val num">144</div>
              <p className="kpi-sub">
                SOTA subtopics across 36 parent engineering questions (LLM, SLM, Fabric &amp; Mech Interp).
              </p>
            </div>
            <div className="kpi-card">
              <p className="eyebrow">36 Zero-GPU Labs</p>
              <div className="kpi-val num">36</div>
              <p className="kpi-sub">
                Zero-GPU Python labs reproducing roofline, cascade, transport, and causal interp limits.
              </p>
            </div>
            <div className="kpi-card">
              <p className="eyebrow">6 Physical &amp; Safety Planes</p>
              <div className="kpi-val num">6</div>
              <p className="kpi-sub">
                LLM Inference, SLM Serving, AI Fabrics, Streaming 3D, WAM MoT, and Mech Interp Safety.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Exploded / Assembled Architectural Sheet */}
      <section className="band">
        <div className="wrap">
          <PromptToSiliconDiagram />
        </div>
      </section>

      {/* Always · 01..03 Invariants Band */}
      <section className="band band-sand">
        <div className="wrap">
          <p className="eyebrow">Operating Invariants</p>
          <h2 style={{ marginTop: 6 }}>
            <Accent text="Three rules that hold on *every sheet*." />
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

      {/* GHOSTS Live-Cluster Honesty Band */}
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
              <p className="eyebrow">Ghosts · Unverified Hardware Gates</p>
              <h2 style={{ marginTop: 6 }}>
                <Accent text="What this local bench *cannot* prove yet." />
              </h2>
              <p className="lead">
                Hatched cards mark measurements that require physical GPUs, switches, or human
                sign-off. We draw them openly so analytical models are never mistaken for cluster
                telemetry.
              </p>
            </div>
            <Link href="/evidence" className="cta ghost" prefetch={false}>
              Inspect Evidence Vault
            </Link>
          </div>

          <div className="grid g3" style={{ marginTop: 24 }}>
            {GHOSTS.map((g) => (
              <article key={g.title} className="ghostcard">
                <span className="ghosttag">{g.tag}</span>
                <h3>{g.title}</h3>
                <p style={{ fontSize: 14 }}>{g.body}</p>
                <p className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                  Gate: {g.gate}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
