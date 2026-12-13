"use client";

import Link from "next/link";
import { useState } from "react";

interface StackLayer {
  id: string;
  code: string;
  name: string;
  shortDesc: string;
  course: string;
  whyQuestion: string;
  fundamentalLimit: string;
  keyLever: string;
  benchTab: "llm" | "slm" | "fabric";
  sotaPlane: "llm" | "slm" | "fabric";
}

const LAYERS: StackLayer[] = [
  {
    id: "l1",
    code: "L1",
    name: "Wire & Transport",
    shortDesc: "Client TCP / QUIC / TLS & Congestion Control",
    course: "CS144 · Networking",
    whyQuestion:
      "Why does a single bloated router queue stall interactive token streaming even when average link bandwidth looks free?",
    fundamentalLimit: "waiting_or_movement",
    keyLever:
      "Explicit Congestion Notification (ECN), Low-Latency Low-Loss Scalable throughput (L4S) queues, and Route Origin Validation (RPKI).",
    benchTab: "fabric",
    sotaPlane: "fabric",
  },
  {
    id: "l2",
    code: "L2",
    name: "Routing & Cascade",
    shortDesc: "RouteLLM SLM/LLM Router & Radix Prefix Cache",
    course: "SLM Serving · Cascades",
    whyQuestion:
      "Why pay frontier GPU memory bandwidth on routine prompts when a small language model answers 70% of requests with matching quality?",
    fundamentalLimit: "incentive_or_proxy_gap",
    keyLever:
      "Confidence-gated Small Language Model (SLM) cascade routing paired with Radix tree prefix cache reuse.",
    benchTab: "slm",
    sotaPlane: "slm",
  },
  {
    id: "l3",
    code: "L3",
    name: "Disaggregated Serving",
    shortDesc: "xPyD Prefill/Decode GPUs & EAGLE-3 Speculative Draft",
    course: "CMU 11-868 · LLM Inference",
    whyQuestion:
      "Why does mixing long prompt prefill with token-by-token decode on the same GPU break Time-Between-Tokens targets?",
    fundamentalLimit: "waiting_or_movement",
    keyLever:
      "Disaggregated xPyD prefill-decode worker pools plus EAGLE-3 speculative draft verification to lift decode arithmetic intensity.",
    benchTab: "llm",
    sotaPlane: "llm",
  },
  {
    id: "l4",
    code: "L4",
    name: "AI Fabric & KV Pool",
    shortDesc: "RoCEv2 / RDMA Cross-Node KV Transfer & L4S AQM",
    course: "CS144 + CMU 11-868",
    whyQuestion:
      "When is moving a Key-Value (KV) cache over Remote Direct Memory Access (RDMA) faster than recomputing the prompt on local silicon?",
    fundamentalLimit: "waiting_or_movement",
    keyLever:
      "Zero-copy RDMA over Converged Ethernet v2 (RoCEv2) transfer budgeted against prefill FLOPs and Active Queue Management (AQM).",
    benchTab: "fabric",
    sotaPlane: "fabric",
  },
  {
    id: "l5",
    code: "L5",
    name: "Silicon Roofline",
    shortDesc: "GPU HBM3 Bandwidth, SRAM Tiling & AWQ INT4/FP4",
    course: "CMU 11-868 + SLM Edge",
    whyQuestion:
      "Why do decode steps leave over 90% of tensor-core compute idle while waiting on High Bandwidth Memory (HBM3)?",
    fundamentalLimit: "boundary_constraint",
    keyLever:
      "On-chip Static RAM (SRAM) FlashAttention tiling and Activation-aware Weight Quantization (AWQ INT4/FP4) to cut bytes moved per token.",
    benchTab: "slm",
    sotaPlane: "llm",
  },
];

export function PromptToSiliconDiagram() {
  const [exploded, setExploded] = useState(true);
  const [selectedId, setSelectedId] = useState<string>("l3");

  const active = LAYERS.find((l) => l.id === selectedId) || LAYERS[2];

  return (
    <div className="sheet" data-testid="p2s-diagram-sheet">
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "12px 20px",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 16,
          paddingBottom: 12,
          borderBottom: "1px solid #dccfba",
        }}
      >
        <div>
          <p className="eyebrow">Figure 01 · End-to-End Prompt Stack</p>
          <h2 style={{ fontSize: "clamp(22px, 2.4vw, 30px)", marginTop: 4 }}>
            Five physical and software layers from wire to silicon
          </h2>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="toggle"
            aria-pressed={exploded}
            data-testid="diagram-toggle"
            onClick={() => setExploded((v) => !v)}
          >
            {exploded ? "Assembled view" : "Exploded view"}
          </button>
        </div>
      </div>

      <div className="split-diagram">
        {/* Crisp Vector Isometric Stack SVG */}
        <div
          style={{
            background: "#f4ede1",
            border: "1px solid #dccfba",
            borderRadius: 6,
            padding: "12px 8px",
            overflow: "hidden",
          }}
        >
          <svg
            viewBox="0 0 640 440"
            width="640"
            height="440"
            role="img"
            aria-label="Interactive five-layer Prompt-to-Silicon architectural stack"
            style={{ width: "100%", height: "auto", display: "block" }}
          >
            <defs>
              <pattern
                id="p2s-hatch"
                width="8"
                height="8"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M-2 10L10 -2M6 10L10 6M-2 2L2 -2"
                  stroke="#9b4019"
                  strokeOpacity="0.22"
                  strokeWidth="1"
                />
              </pattern>
            </defs>

            {/* Vertical Prompt Signal Spine */}
            <line
              x1="168"
              y1="26"
              x2="168"
              y2={exploded ? 416 : 330}
              stroke="#5e5045"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <text
              x="168"
              y="18"
              textAnchor="middle"
              fill="#5e5045"
              fontFamily="JetBrains Mono, monospace"
              fontSize="11"
            >
              PROMPT IN ↓
            </text>

            {LAYERS.map((layer, idx) => {
              const isSel = layer.id === active.id;
              const baseY = 58 + idx * 54;
              const offsetY = exploded ? idx * 20 : 0;
              const fillTop = isSel ? "#faeee8" : "#fbf8f2";
              const fillSide = isSel ? "#e3b98f" : "#ece4d5";
              const stroke = isSel ? "#9b4019" : "#211a16";
              const strokeW = isSel ? 2 : 1.4;

              return (
                <g
                  key={layer.id}
                  className="diagram-layer"
                  data-testid={`diagram-layer-${layer.id}`}
                  data-selected={isSel ? "true" : "false"}
                  tabIndex={0}
                  role="button"
                  aria-label={`Select ${layer.code} ${layer.name}`}
                  aria-pressed={isSel}
                  style={{ transform: `translateY(${offsetY}px)`, scrollMarginTop: 96 }}
                  onClick={() => setSelectedId(layer.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedId(layer.id);
                    }
                  }}
                >
                  {/* Full-row hit target so clicks anywhere on the layer register cleanly */}
                  <rect
                    x="20"
                    y={baseY - 22}
                    width="600"
                    height="56"
                    fill="rgba(0,0,0,0.001)"
                  />
                  {/* Isometric slab: top face + front-left + front-right */}
                  <polygon
                    points={`168,${baseY - 22} 312,${baseY} 168,${baseY + 22} 24,${baseY}`}
                    fill={fillTop}
                    stroke={stroke}
                    strokeWidth={strokeW}
                  />
                  {isSel && (
                    <polygon
                      points={`168,${baseY - 22} 312,${baseY} 168,${baseY + 22} 24,${baseY}`}
                      fill="url(#p2s-hatch)"
                      pointerEvents="none"
                    />
                  )}
                  <polygon
                    points={`24,${baseY} 168,${baseY + 22} 168,${baseY + 34} 24,${baseY + 12}`}
                    fill={fillSide}
                    stroke={stroke}
                    strokeWidth={strokeW}
                  />
                  <polygon
                    points={`168,${baseY + 22} 312,${baseY} 312,${baseY + 12} 168,${baseY + 34}`}
                    fill={isSel ? "#d49f6e" : "#dccfba"}
                    stroke={stroke}
                    strokeWidth={strokeW}
                  />

                  {/* Layer Code on Slab */}
                  <text
                    x="168"
                    y={baseY + 4}
                    textAnchor="middle"
                    fill={isSel ? "#9b4019" : "#211a16"}
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="12"
                    fontWeight="500"
                  >
                    {layer.code}
                  </text>

                  {/* Leader line to right-side architectural callout label */}
                  <line
                    x1="312"
                    y1={baseY + 4}
                    x2="348"
                    y2={baseY + 4}
                    stroke={stroke}
                    strokeWidth={isSel ? 1.8 : 1}
                  />
                  <circle cx="312" cy={baseY + 4} r="3" fill={stroke} />

                  <text
                    x="356"
                    y={baseY + 1}
                    fill={isSel ? "#9b4019" : "#211a16"}
                    fontFamily="Fraunces, Georgia, serif"
                    fontSize="16"
                  >
                    {layer.code} · {layer.name}
                  </text>
                  <text
                    x="356"
                    y={baseY + 17}
                    fill="#5e5045"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10.5"
                  >
                    {layer.shortDesc}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Layer Architectural Callout Panel */}
        <aside
          className="card"
          style={{ borderColor: "#9b4019", borderWidth: 1.5 }}
          data-testid="diagram-callout"
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            <span className="badge rust">
              {active.code} · {active.course}
            </span>
            <span className="badge">Limit: {active.fundamentalLimit}</span>
          </div>

          <h3 style={{ marginTop: 4 }}>{active.name}</h3>
          <p className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
            {active.shortDesc}
          </p>

          <div style={{ borderTop: "1px solid #dccfba", paddingTop: 10 }}>
            <p className="eyebrow">Core Why Question</p>
            <p style={{ marginTop: 4, color: "#211a16" }}>{active.whyQuestion}</p>
          </div>

          <div style={{ borderTop: "1px solid #dccfba", paddingTop: 10 }}>
            <p className="eyebrow">Key Engineering Lever</p>
            <p style={{ marginTop: 4, color: "#211a16" }}>{active.keyLever}</p>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
            <Link
              href={`/bench?plane=${active.benchTab}`}
              className="cta"
              prefetch={false}
              style={{ fontSize: 14, minHeight: 40 }}
            >
              Open in 3-Plane Bench
            </Link>
            <Link
              href={`/sota?plane=${active.sotaPlane}`}
              className="cta ghost"
              prefetch={false}
              style={{ fontSize: 14, minHeight: 40 }}
            >
              Inspect SOTA Topics
            </Link>
          </div>
        </aside>
      </div>

      <div className="figfoot">
        <p className="cap">
          Click any slab (L1–L5) to inspect its physical bottleneck and jump straight to the matching
          Zero-GPU calculator or SOTA atlas slice.
        </p>
        <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
          VIEW: {exploded ? "EXPLODED (SEPARATED)" : "ASSEMBLED (COMPACT)"}
        </span>
      </div>
    </div>
  );
}
