"use client";

import { useEffect, useState } from "react";
import { Accent, TitleBlock } from "@/components/Chrome";

interface DeckSlide {
  num: string;
  eyebrow: string;
  title: string;
  dark: boolean;
  lead: string;
  points: { label: string; detail: string }[];
  footerNote: string;
}

const SLIDES: DeckSlide[] = [
  {
    num: "01",
    eyebrow: "Slide 01 / 06 · Thesis",
    title: "AI latency is a *five-layer* physical problem, not just a model size problem.",
    dark: true,
    lead: "One prompt traverses transport queues, router cascades, prefill-decode schedulers, cross-node RDMA fabrics, and GPU HBM3 memory channels.",
    points: [
      {
        label: "Coupled Bottlenecks",
        detail: "Fixing only GPU kernels leaves router bufferbloat and prefill interference untouched.",
      },
      {
        label: "Plain-Language First",
        detail: "Every mechanism bottoms out in one of six fundamental physical or data limits.",
      },
      {
        label: "Zero-GPU Reproducibility",
        detail: "24 deterministic Python labs verify scaling laws before spending cluster hours.",
      },
    ],
    footerNote: "Prompt-to-Silicon OS · Executive Architecture Briefing",
  },
  {
    num: "02",
    eyebrow: "Slide 02 / 06 · Plane 1 (CMU 11-868)",
    title: "LLM decode starves on *HBM3 memory bandwidth*, while prefill saturates compute.",
    dark: false,
    lead: "On an H100-class GPU (ridge point ~295 FLOPs/byte), small-batch decode reads full weights per token and sits deep in the memory-bound regime.",
    points: [
      {
        label: "Disaggregated xPyD",
        detail: "Separating prefill and decode pools prevents long prompts from stalling Time-Per-Output-Token.",
      },
      {
        label: "PagedAttention",
        detail: "Fixed 16-token KV blocks cut memory fragmentation from >50% down to single digits.",
      },
      {
        label: "Disproof Test",
        detail: "Falsified if profiler counters show TPOT scaling with Tensor Core clock rather than HBM3 bandwidth.",
      },
    ],
    footerNote: "Plane 1 · 8 Zero-GPU Labs · 32 SOTA Subtopics",
  },
  {
    num: "03",
    eyebrow: "Slide 03 / 06 · Plane 2 (SLM Serving)",
    title: "Small model cascades cut *70%+ of frontier cost* without blind quality collapse.",
    dark: false,
    lead: "Confidence-gated routing sends routine prompts to quantized 7B Small Language Models (SLMs) and reserves frontier GPUs for hard spillover.",
    points: [
      {
        label: "AWQ INT4 & Edge Fit",
        detail: "4-bit weight quantization shrinks a 7B model into ~4 GB so laptops and 24 GB GPUs run locally.",
      },
      {
        label: "EAGLE-3 Speculative Draft",
        detail: "High draft acceptance multiplies decoded tokens per HBM weight read.",
      },
      {
        label: "Dedicated vs Serverless",
        detail: "Breakeven QPS pinpoints exactly when owning GPU capacity beats per-token API pricing.",
      },
    ],
    footerNote: "Plane 2 · 8 Zero-GPU Labs · 32 SOTA Subtopics",
  },
  {
    num: "04",
    eyebrow: "Slide 04 / 06 · Plane 3 (CS144 Fabrics)",
    title: "Cross-node KV pools only win when *RDMA fabric goodput* beats local recompute.",
    dark: false,
    lead: "400GbE RoCEv2 transfers beat local prefill recompute only when switch queues stay shallow and pause storms do not collapse line rate.",
    points: [
      {
        label: "Bufferbloat vs L4S AQM",
        detail: "Deep multi-BDP switch buffers inflate tail delay; DualPI2/L4S holds queues sub-millisecond.",
      },
      {
        label: "AIMD Fairness",
        detail: "One aggressive flow (high β) steals shared fabric bandwidth and breaks Jain fairness.",
      },
      {
        label: "RPKI Route Origin Validation",
        detail: "Enforcing cryptographic origin checks drops invalid BGP hijack announcements at the edge.",
      },
    ],
    footerNote: "Plane 3 · 8 Zero-GPU Labs · 32 SOTA Subtopics",
  },
  {
    num: "05",
    eyebrow: "Slide 05 / 06 · Cryptographic Provenance",
    title: "Every bench calculation emits a *SHA-256 receipt* linked into an audit chain.",
    dark: true,
    lead: "Canonical JSON hashing binds exact inputs, deterministic outputs, and the previous ledger head so silent edits are impossible.",
    points: [
      {
        label: "Content-Addressed",
        detail: "Identical inputs always reproduce the exact same input_sha256 and output_sha256 digests.",
      },
      {
        label: "1-Byte Tamper Detection",
        detail: "Mutating a single field at entry #1 immediately flags first_broken_index = 1.",
      },
      {
        label: "Epistemic Flags",
        detail: "Every receipt explicitly records hardware_validated: false and claims_allowed: false.",
      },
    ],
    footerNote: "Audit Vault · Live Verification on Sheet 04",
  },
  {
    num: "06",
    eyebrow: "Slide 06 / 06 · Honest Boundaries & Roadmap",
    title: "Zero-GPU models guide *what to measure next* on physical clusters.",
    dark: false,
    lead: "We separate verified analytical math from unrun hardware validation so engineering teams never confuse simulation with silicon telemetry.",
    points: [
      {
        label: "Gate 1 · H100/B200 Profiling",
        detail: "Capture real Nsight Compute counters to calibrate roofline efficiency factors.",
      },
      {
        label: "Gate 2 · 400GbE RoCEv2 Trace",
        detail: "Measure tail KV transfer latency under incast and ECN/PFC switch policies.",
      },
      {
        label: "Gate 3 · Human Meaning Review",
        detail: "Complete human Accept/Revise/Reject sign-off before releasing external claims.",
      },
    ],
    footerNote: "End of Briefing · Use ← / → keys or Print",
  },
];

export default function Sheet05DeckPage() {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        setIdx((i) => Math.min(SLIDES.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        setIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const slide = SLIDES[idx];

  return (
    <>
      <section className="dk band band-tight no-print">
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
            <div style={{ maxWidth: 700 }}>
              <p className="eyebrow">Sheet 05 / 05 · Executive Architecture Deck</p>
              <h1 style={{ marginTop: 8 }}>
                <Accent text="Six printable sheets for *architecture reviews*." />
              </h1>
              <p className="lead">
                Step through with keyboard arrows (← / →) or print directly to PDF.
              </p>
            </div>
            <TitleBlock
              sheet="SHEET 05 / 05"
              title="Executive Architecture Deck"
              rev="REV 1.0"
              date="2026-12"
              status="6 SLIDES · PRINT"
              dark
            />
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          {/* Interactive Controls */}
          <div
            className="no-print"
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              marginBottom: 20,
            }}
          >
            <div className="seg" role="tablist" aria-label="Slide selector">
              {SLIDES.map((s, i) => (
                <button
                  key={s.num}
                  type="button"
                  role="tab"
                  aria-pressed={i === idx}
                  aria-selected={i === idx}
                  data-testid={`deck-slide-btn-${s.num}`}
                  onClick={() => setIdx(i)}
                >
                  {s.num}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="cta ghost"
                disabled={idx === 0}
                onClick={() => setIdx((i) => Math.max(0, i - 1))}
              >
                ← Prev
              </button>
              <button
                type="button"
                className="cta ghost"
                disabled={idx === SLIDES.length - 1}
                onClick={() => setIdx((i) => Math.min(SLIDES.length - 1, i + 1))}
              >
                Next →
              </button>
              <button
                type="button"
                className="cta"
                onClick={() => window.print()}
              >
                Print Deck
              </button>
            </div>
          </div>

          {/* Active Slide View */}
          <article
            className={`deck-card ${slide.dark ? "dark-slide" : ""}`}
            data-testid="deck-active-slide"
          >
            <div>
              <p className="eyebrow">{slide.eyebrow}</p>
              <h2 style={{ marginTop: 10, maxWidth: "24ch" }}>
                <Accent text={slide.title} />
              </h2>
              <p
                style={{
                  fontSize: 18,
                  maxWidth: "66ch",
                  marginTop: 14,
                  color: slide.dark ? "#ece4d5" : "#5e5045",
                }}
              >
                {slide.lead}
              </p>

              <div className="grid g3" style={{ marginTop: 28 }}>
                {slide.points.map((pt) => (
                  <div
                    key={pt.label}
                    style={{
                      borderTop: `1.5px solid ${slide.dark ? "#e3b98f" : "#211a16"}`,
                      paddingTop: 12,
                    }}
                  >
                    <h3
                      style={{
                        fontSize: 20,
                        color: slide.dark ? "#fbf8f2" : "#211a16",
                      }}
                    >
                      {pt.label}
                    </h3>
                    <p
                      style={{
                        marginTop: 6,
                        fontSize: 14,
                        color: slide.dark ? "#ece4d5" : "#5e5045",
                      }}
                    >
                      {pt.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
                borderTop: `1px solid ${slide.dark ? "#635549" : "#dccfba"}`,
                paddingTop: 14,
              }}
            >
              <span className="mono" style={{ fontSize: 12 }}>
                {slide.footerNote}
              </span>
              <span className="mono" style={{ fontSize: 12 }}>
                SLIDE {slide.num} / 06
              </span>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
