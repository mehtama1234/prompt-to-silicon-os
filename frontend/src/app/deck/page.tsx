"use client";

import { ReactNode, useEffect, useState } from "react";
import { Accent, TitleBlock } from "@/components/Chrome";

interface SlidePoint {
  label: string;
  detail: string;
}

interface DeckSlide {
  num: string;
  shortLabel: string;
  eyebrow: string;
  title: string;
  dark: boolean;
  lead: string;
  visualTitle: string;
  visualCaption: string;
  renderVisual: () => ReactNode;
  points: SlidePoint[];
  footerNote: string;
}

function Slide01Visual() {
  const rows = [
    { label: "Language Model Chip", ms: 145, w: 232, color: "#e3b98f" },
    { label: "Small Model Router", ms: 18, w: 36, color: "#d5a375" },
    { label: "Server Network Link", ms: 42, w: 72, color: "#c98b5b" },
    { label: "Live 3D Scene Update", ms: 34, w: 58, color: "#b66838" },
    { label: "Robot Video Control", ms: 68, w: 112, color: "#9b4019" },
    { label: "Internal Safety Check", ms: 12, w: 24, color: "#cdbfad" },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}>
      <svg
        viewBox="0 0 560 226"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Coupled request wait-time breakdown bar chart across physical layers"
      >
        <rect x="0" y="0" width="560" height="226" rx="6" fill="#2b221c" stroke="#635549" />
        <text x="16" y="24" fill="#e3b98f" fontSize="11" fontFamily="JetBrains Mono, monospace">
          END-TO-END WAIT TIME ACROSS COUPLED PHYSICAL LAYERS (MILLISECONDS)
        </text>
        {rows.map((r, i) => {
          const y = 42 + i * 28;
          return (
            <g key={r.label}>
              <text x="16" y={y + 13} fill="#fbf8f2" fontSize="12" fontFamily="Inter Tight, sans-serif">
                {r.label}
              </text>
              <rect x="196" y={y} width="280" height="18" rx="3" fill="#3a2e26" stroke="#54493f" />
              <rect x="196" y={y} width={r.w} height="18" rx="3" fill={r.color} />
              <text
                x={196 + r.w + 8}
                y={y + 13}
                fill="#ece4d5"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
              >
                {r.ms} ms
              </text>
            </g>
          );
        })}
        <line x1="196" y1="212" x2="476" y2="212" stroke="#635549" />
        <text x="196" y="222" fill="#e3b98f" fontSize="10" fontFamily="JetBrains Mono, monospace">
          0 ms
        </text>
        <text x="325" y="222" fill="#e3b98f" fontSize="10" fontFamily="JetBrains Mono, monospace">
          90 ms
        </text>
        <text x="444" y="222" fill="#e3b98f" fontSize="10" fontFamily="JetBrains Mono, monospace">
          180 ms
        </text>
      </svg>
    </div>
  );
}

function Slide02Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "713px" }}>
      <svg
        viewBox="0 0 560 218"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Chip math speed versus chip memory read speed comparison chart"
      >
        <rect x="0" y="0" width="560" height="218" rx="6" fill="#f4ede1" stroke="#dccfba" />
        <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          WHY WORD-BY-WORD OUTPUT WAITS ON CHIP MEMORY READ SPEED
        </text>

        <rect x="16" y="38" width="254" height="164" rx="5" fill="#fbf8f2" stroke="#dccfba" />
        <text x="30" y="60" fill="#211a16" fontSize="13" fontWeight="600" fontFamily="Inter Tight, sans-serif">
          Reading the Input Prompt
        </text>
        <text x="30" y="78" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
          Processes many input words together
        </text>
        <text x="30" y="106" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          Math units busy
        </text>
        <rect x="30" y="113" width="220" height="18" rx="3" fill="#ece4d5" />
        <rect x="30" y="113" width="204" height="18" rx="3" fill="#3a2e26" />
        <text x="200" y="126" fill="#fbf8f2" fontSize="11" fontFamily="JetBrains Mono, monospace">
          93%
        </text>
        <text x="30" y="152" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          Memory read bus
        </text>
        <rect x="30" y="159" width="220" height="18" rx="3" fill="#ece4d5" />
        <rect x="30" y="159" width="76" height="18" rx="3" fill="#7a5230" />
        <text x="112" y="172" fill="#3a2e26" fontSize="11" fontFamily="JetBrains Mono, monospace">
          35%
        </text>
        <text x="30" y="194" fill="#3a2e26" fontSize="11" fontFamily="JetBrains Mono, monospace">
          Limit: Chip math speed
        </text>

        <rect x="290" y="38" width="254" height="164" rx="5" fill="#fbf8f2" stroke="#9b4019" strokeWidth="1.5" />
        <text x="304" y="60" fill="#211a16" fontSize="13" fontWeight="600" fontFamily="Inter Tight, sans-serif">
          Writing Output Words
        </text>
        <text x="304" y="78" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
          Re-reads all model weights for each word
        </text>
        <text x="304" y="106" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          Math units busy
        </text>
        <rect x="304" y="113" width="220" height="18" rx="3" fill="#ece4d5" />
        <rect x="304" y="113" width="26" height="18" rx="3" fill="#3a2e26" />
        <text x="336" y="126" fill="#3a2e26" fontSize="11" fontFamily="JetBrains Mono, monospace">
          12%
        </text>
        <text x="304" y="152" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          Memory read bus
        </text>
        <rect x="304" y="159" width="220" height="18" rx="3" fill="#ece4d5" />
        <rect x="304" y="159" width="212" height="18" rx="3" fill="#9b4019" />
        <text x="470" y="172" fill="#fbf8f2" fontSize="11" fontFamily="JetBrains Mono, monospace">
          96%
        </text>
        <text x="304" y="194" fill="#9b4019" fontSize="11" fontFamily="JetBrains Mono, monospace">
          Limit: Chip memory read speed
        </text>
      </svg>
    </div>
  );
}

function Slide03Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}>
      <svg
        viewBox="0 0 560 218"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Small model routing flow and 70 percent cost reduction comparison"
      >
        <rect x="0" y="0" width="560" height="218" rx="6" fill="#f4ede1" stroke="#dccfba" />
        <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          CONFIDENCE-CHECKED ROUTING CUTS SERVING COST BY OVER 70%
        </text>

        <rect x="16" y="76" width="118" height="62" rx="5" fill="#3a2e26" />
        <text x="75" y="102" textAnchor="middle" fill="#fbf8f2" fontSize="12" fontWeight="600" fontFamily="Inter Tight, sans-serif">
          100% Prompts
        </text>
        <text x="75" y="120" textAnchor="middle" fill="#e3b98f" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Difficulty score
        </text>

        <line x1="134" y1="95" x2="188" y2="66" stroke="#3a2e26" strokeWidth="2" />
        <line x1="134" y1="118" x2="188" y2="148" stroke="#9b4019" strokeWidth="2" />

        <rect x="190" y="38" width="194" height="58" rx="5" fill="#fbf8f2" stroke="#3a2e26" strokeWidth="1.5" />
        <text x="202" y="59" fill="#211a16" fontSize="12" fontWeight="600" fontFamily="Inter Tight, sans-serif">
          75% Simple Prompts -&gt; Small Model
        </text>
        <text x="202" y="77" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          4-bit compressed · ~4 GB memory
        </text>

        <rect x="190" y="118" width="194" height="58" rx="5" fill="#fbf8f2" stroke="#9b4019" strokeWidth="1.5" />
        <text x="202" y="139" fill="#9b4019" fontSize="12" fontWeight="600" fontFamily="Inter Tight, sans-serif">
          25% Hard Prompts -&gt; Large Model
        </text>
        <text x="202" y="157" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          Full reasoning capacity reserved
        </text>

        <rect x="404" y="38" width="140" height="164" rx="5" fill="#fbf8f2" stroke="#dccfba" />
        <text x="416" y="54" fill="#211a16" fontSize="11" fontFamily="JetBrains Mono, monospace">
          RELATIVE COST
        </text>
        <rect x="424" y="84" width="36" height="86" rx="3" fill="#9b4019" />
        <text x="442" y="186" textAnchor="middle" fill="#5e5045" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Large only
        </text>
        <text x="442" y="78" textAnchor="middle" fill="#9b4019" fontSize="11" fontFamily="JetBrains Mono, monospace">
          100%
        </text>

        <rect x="486" y="143" width="36" height="27" rx="3" fill="#3a2e26" />
        <text x="504" y="186" textAnchor="middle" fill="#5e5045" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Routed
        </text>
        <text x="504" y="137" textAnchor="middle" fill="#211a16" fontSize="11" fontFamily="JetBrains Mono, monospace">
          28%
        </text>
        <text x="16" y="200" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          Fallback check: if small-model confidence drops below threshold, prompt reroutes to large model.
        </text>
      </svg>
    </div>
  );
}

function Slide04Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}>
      <svg
        viewBox="0 0 560 218"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Network memory copy time versus local recompute time break-even chart"
      >
        <rect x="0" y="0" width="560" height="218" rx="6" fill="#f4ede1" stroke="#dccfba" />
        <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          WHEN COPYING SAVED MEMORY OVER THE NETWORK BEATS RECOMPUTING LOCALLY
        </text>
        <line x1="64" y1="176" x2="528" y2="176" stroke="#3a2e26" strokeWidth="1.5" />
        <line x1="64" y1="42" x2="64" y2="176" stroke="#3a2e26" strokeWidth="1.5" />
        <line x1="64" y1="112" x2="520" y2="112" stroke="#3a2e26" strokeWidth="2" strokeDasharray="6 4" />
        <text x="348" y="104" fill="#3a2e26" fontSize="11" fontFamily="JetBrains Mono, monospace">
          Recompute locally (~45 ms)
        </text>
        <path
          d="M 64 156 L 200 148 L 310 112 L 410 68 L 515 48"
          fill="none"
          stroke="#9b4019"
          strokeWidth="2.5"
        />
        <rect x="65" y="114" width="244" height="61" fill="#3a2e26" fillOpacity="0.08" />
        <text x="82" y="136" fill="#211a16" fontSize="11" fontWeight="600" fontFamily="Inter Tight, sans-serif">
          Copying wins (shallow switch queues)
        </text>
        <circle cx="310" cy="112" r="5" fill="#9b4019" stroke="#fbf8f2" strokeWidth="1.5" />
        <text x="318" y="130" fill="#9b4019" fontSize="11" fontFamily="JetBrains Mono, monospace">
          Break-even point
        </text>
        <text x="380" y="60" fill="#9b4019" fontSize="11" fontWeight="600" fontFamily="Inter Tight, sans-serif">
          Switch pause storm:
        </text>
        <text x="380" y="75" fill="#9b4019" fontSize="11" fontFamily="Inter Tight, sans-serif">
          recomputing is faster
        </text>
        <text x="296" y="200" textAnchor="middle" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          Network Switch Queue Depth &amp; Pause-Frame Pressure -&gt;
        </text>
        <text x="16" y="112" fill="#5e5045" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Wait
        </text>
        <text x="16" y="125" fill="#5e5045" fontSize="10" fontFamily="JetBrains Mono, monospace">
          (ms)
        </text>
      </svg>
    </div>
  );
}

function Slide05Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}>
      <svg
        viewBox="0 0 560 218"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Live 3D scene memory growth with and without render-error filtering"
      >
        <rect x="0" y="0" width="560" height="218" rx="6" fill="#f4ede1" stroke="#dccfba" />
        <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          CHIP MEMORY USE OVER TIME FOR LIVE 3D SCENE RECONSTRUCTION
        </text>
        <line x1="64" y1="176" x2="528" y2="176" stroke="#3a2e26" strokeWidth="1.5" />
        <line x1="64" y1="42" x2="64" y2="176" stroke="#3a2e26" strokeWidth="1.5" />
        <line x1="64" y1="74" x2="524" y2="74" stroke="#9b4019" strokeWidth="1.5" strokeDasharray="5 4" />
        <text x="316" y="66" fill="#9b4019" fontSize="11" fontFamily="JetBrains Mono, monospace">
          Edge chip memory ceiling (crash above)
        </text>
        <path d="M 64 162 L 190 120 L 310 74 L 380 48" fill="none" stroke="#9b4019" strokeWidth="2.5" />
        <circle cx="310" cy="74" r="5" fill="#9b4019" />
        <text x="148" y="96" fill="#9b4019" fontSize="11" fontWeight="600" fontFamily="Inter Tight, sans-serif">
          Keep every frame (crashes)
        </text>
        <path d="M 64 162 L 160 132 L 260 124 L 380 122 L 516 121" fill="none" stroke="#3a2e26" strokeWidth="2.5" />
        <text x="266" y="144" fill="#211a16" fontSize="11" fontWeight="600" fontFamily="Inter Tight, sans-serif">
          Update only high-error pixels (stays flat and safe)
        </text>
        <text x="296" y="200" textAnchor="middle" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          Camera Frames Processed Over Time -&gt;
        </text>
        <text x="16" y="110" fill="#5e5045" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Chip
        </text>
        <text x="16" y="123" fill="#5e5045" fontSize="10" fontFamily="JetBrains Mono, monospace">
          RAM
        </text>
      </svg>
    </div>
  );
}

function Slide06Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}>
      <svg
        viewBox="0 0 560 218"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Robot control loop frame time budget before and after removing training-only video helpers"
      >
        <rect x="0" y="0" width="560" height="218" rx="6" fill="#f4ede1" stroke="#dccfba" />
        <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          ROBOT &amp; VEHICLE CONTROL CYCLE BUDGET (10 ACTIONS PER SECOND = 100 MS LIMIT)
        </text>
        <line x1="364" y1="42" x2="364" y2="180" stroke="#9b4019" strokeWidth="2" strokeDasharray="5 4" />
        <text x="372" y="54" fill="#9b4019" fontSize="11" fontFamily="JetBrains Mono, monospace">
          100 ms real-time limit
        </text>

        <text x="16" y="84" fill="#211a16" fontSize="12" fontWeight="600" fontFamily="Inter Tight, sans-serif">
          With training-only video helper
        </text>
        <rect x="16" y="92" width="160" height="26" rx="3" fill="#3a2e26" />
        <text x="96" y="109" textAnchor="middle" fill="#fbf8f2" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Action branch (54 ms)
        </text>
        <rect x="178" y="92" width="246" height="26" rx="3" fill="#9b4019" />
        <text x="301" y="109" textAnchor="middle" fill="#fbf8f2" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Extra video generator (84 ms) -&gt; 138 ms MISS
        </text>

        <text x="16" y="148" fill="#211a16" fontSize="12" fontWeight="600" fontFamily="Inter Tight, sans-serif">
          After removing training-only helper
        </text>
        <rect x="16" y="156" width="160" height="26" rx="3" fill="#3a2e26" />
        <text x="96" y="173" textAnchor="middle" fill="#fbf8f2" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Action branch (54 ms)
        </text>
        <rect x="178" y="156" width="54" height="26" rx="3" fill="#7a5230" />
        <text x="242" y="173" fill="#211a16" fontSize="11" fontFamily="JetBrains Mono, monospace">
          72 ms total · PASSES 100 ms budget
        </text>
        <text x="16" y="204" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          Training uses future-video prediction to teach physics; deployment removes it to hit frame timing.
        </text>
      </svg>
    </div>
  );
}

function Slide07Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}>
      <svg
        viewBox="0 0 560 222"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Signal rotation diagram showing how training pressure hides signals from a frozen safety detector"
      >
        <rect x="0" y="0" width="560" height="222" rx="6" fill="#f4ede1" stroke="#dccfba" />
        <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          HOW TRAINING PRESSURE ROTATES INTERNAL SIGNALS PAST A FROZEN DETECTOR
        </text>

        <rect x="16" y="38" width="268" height="170" rx="5" fill="#fbf8f2" stroke="#dccfba" />
        <circle cx="136" cy="128" r="62" fill="none" stroke="#dccfba" strokeWidth="1.5" />
        <line x1="60" y1="128" x2="226" y2="128" stroke="#3a2e26" strokeWidth="2" />
        <text x="164" y="144" fill="#3a2e26" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Frozen detector
        </text>
        <line x1="136" y1="128" x2="196" y2="112" stroke="#5e5045" strokeWidth="3" />
        <circle cx="196" cy="112" r="4" fill="#5e5045" />
        <text x="204" y="116" fill="#3a2e26" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Before (caught)
        </text>
        <line x1="136" y1="128" x2="133" y2="68" stroke="#9b4019" strokeWidth="3" />
        <circle cx="133" cy="68" r="4" fill="#9b4019" />
        <text x="28" y="62" fill="#9b4019" fontSize="10" fontWeight="600" fontFamily="JetBrains Mono, monospace">
          After updates (rotated)
        </text>
        <path d="M 164 120 A 30 30 0 0 0 135 98" fill="none" stroke="#9b4019" strokeWidth="1.5" strokeDasharray="3 2" />
        <text x="148" y="88" fill="#9b4019" fontSize="10" fontFamily="JetBrains Mono, monospace">
          ~90 deg
        </text>

        <rect x="300" y="38" width="244" height="170" rx="5" fill="#fbf8f2" stroke="#dccfba" />
        <text x="314" y="62" fill="#211a16" fontSize="13" fontWeight="600" fontFamily="Inter Tight, sans-serif">
          Why the frozen check goes quiet
        </text>
        <text x="314" y="84" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
          Detector reads one fixed direction.
        </text>
        <text x="314" y="106" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
          Training rotates the internal signal
        </text>
        <text x="314" y="122" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
          nearly perpendicular to that axis.
        </text>
        <text x="314" y="144" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
          Detector score drops near zero while
        </text>
        <text x="314" y="160" fill="#9b4019" fontSize="11" fontWeight="600" fontFamily="Inter Tight, sans-serif">
          unsafe model outputs stay active.
        </text>
        <rect x="314" y="172" width="216" height="24" rx="4" fill="#faeee8" stroke="#9b4019" />
        <text x="422" y="188" textAnchor="middle" fill="#9b4019" fontSize="10" fontFamily="JetBrains Mono, monospace">
          ACTION: BLOCK ROLLOUT ON DRIFT
        </text>
      </svg>
    </div>
  );
}

function Slide08Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}>
      <svg
        viewBox="0 0 560 214"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Linked cryptographic hash chain diagram detecting a single-byte edit"
      >
        <rect x="0" y="0" width="560" height="214" rx="6" fill="#2b221c" stroke="#635549" />
        <text x="16" y="24" fill="#e3b98f" fontSize="11" fontFamily="JetBrains Mono, monospace">
          LINKED HASH RECEIPT CHAIN: ONE CHANGED CHARACTER BREAKS ALL LATER ENTRIES
        </text>

        <rect x="16" y="44" width="154" height="114" rx="5" fill="#3a2e26" stroke="#e3b98f" strokeWidth="1.5" />
        <text x="28" y="64" fill="#e3b98f" fontSize="11" fontFamily="JetBrains Mono, monospace">
          RECORD A · VALID
        </text>
        <text x="28" y="84" fill="#fbf8f2" fontSize="11" fontFamily="Inter Tight, sans-serif">
          Inputs + Outputs
        </text>
        <text x="28" y="104" fill="#ece4d5" fontSize="10" fontFamily="JetBrains Mono, monospace">
          prev: genesis
        </text>
        <text x="28" y="122" fill="#e3b98f" fontSize="10" fontFamily="JetBrains Mono, monospace">
          hash: 8a4f...c19
        </text>
        <text x="28" y="144" fill="#ece4d5" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Matches stored hash
        </text>

        <line x1="170" y1="100" x2="202" y2="100" stroke="#e3b98f" strokeWidth="2" />

        <rect x="204" y="44" width="154" height="114" rx="5" fill="#4d261b" stroke="#9b4019" strokeWidth="1.5" />
        <text x="216" y="64" fill="#e3b98f" fontSize="11" fontFamily="JetBrains Mono, monospace">
          RECORD B · 1-BYTE EDIT
        </text>
        <text x="216" y="84" fill="#fbf8f2" fontSize="11" fontFamily="Inter Tight, sans-serif">
          Number silently altered
        </text>
        <text x="216" y="104" fill="#ece4d5" fontSize="10" fontFamily="JetBrains Mono, monospace">
          prev: 8a4f...c19
        </text>
        <text x="216" y="122" fill="#e3b98f" fontSize="10" fontFamily="JetBrains Mono, monospace">
          hash: MISMATCH
        </text>
        <text x="216" y="144" fill="#e3b98f" fontSize="10" fontFamily="JetBrains Mono, monospace">
          first_broken_index = 1
        </text>

        <line x1="358" y1="100" x2="390" y2="100" stroke="#e3b98f" strokeWidth="2" strokeDasharray="4 3" />

        <rect x="392" y="44" width="152" height="114" rx="5" fill="#3a2e26" stroke="#9b4019" strokeWidth="1.5" />
        <text x="404" y="64" fill="#e3b98f" fontSize="11" fontFamily="JetBrains Mono, monospace">
          RECORD C · BROKEN
        </text>
        <text x="404" y="84" fill="#fbf8f2" fontSize="11" fontFamily="Inter Tight, sans-serif">
          Later record invalidated
        </text>
        <text x="404" y="104" fill="#ece4d5" fontSize="10" fontFamily="JetBrains Mono, monospace">
          prev: expected old B
        </text>
        <text x="404" y="122" fill="#e3b98f" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Offline check exits 1
        </text>
        <text x="404" y="144" fill="#ece4d5" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Silent edits blocked
        </text>

        <text x="16" y="192" fill="#ece4d5" fontSize="11" fontFamily="JetBrains Mono, monospace">
          Zero-dependency offline verifier inspects exported JSON bundles without trusting the server.
        </text>
      </svg>
    </div>
  );
}

function Slide09Visual() {
  const checks = [
    { name: "Serving Wait Limit", status: "PASS", ok: true },
    { name: "Network Link Queue", status: "PASS", ok: true },
    { name: "3D & Robot Frame Budget", status: "PASS", ok: true },
    { name: "Safety Detector Drift", status: "BLOCKED (drift)", ok: false },
    { name: "Receipt Hash Chain", status: "PASS", ok: true },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}>
      <svg
        viewBox="0 0 560 220"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Pre-flight release gate scorecard showing blocked rollout"
      >
        <rect x="0" y="0" width="560" height="220" rx="6" fill="#f4ede1" stroke="#dccfba" />
        <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          PRE-FLIGHT RELEASE GATE: ANY SINGLE FAILURE BLOCKS DEPLOYMENT
        </text>
        {checks.map((c, i) => {
          const y = 38 + i * 29;
          return (
            <g key={c.name}>
              <rect
                x="16"
                y={y}
                width="344"
                height="24"
                rx="4"
                fill="#fbf8f2"
                stroke={c.ok ? "#dccfba" : "#9b4019"}
                strokeWidth={c.ok ? "1" : "1.5"}
              />
              <text x="28" y={y + 16} fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
                {c.name}
              </text>
              <rect
                x="212"
                y={y + 3}
                width="140"
                height="18"
                rx="3"
                fill={c.ok ? "#ece4d5" : "#faeee8"}
                stroke={c.ok ? "#3a2e26" : "#9b4019"}
              />
              <text
                x="282"
                y={y + 15}
                textAnchor="middle"
                fill={c.ok ? "#211a16" : "#9b4019"}
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                {c.status}
              </text>
            </g>
          );
        })}
        <rect x="376" y="38" width="168" height="140" rx="5" fill="#3a2e26" stroke="#9b4019" strokeWidth="1.5" />
        <text x="460" y="64" textAnchor="middle" fill="#e3b98f" fontSize="10" fontFamily="JetBrains Mono, monospace">
          RELEASE VERDICT
        </text>
        <text x="460" y="92" textAnchor="middle" fill="#fbf8f2" fontSize="16" fontWeight="600" fontFamily="Source Serif 4, Georgia, serif">
          BLOCKED
        </text>
        <text x="460" y="116" textAnchor="middle" fill="#ece4d5" fontSize="11" fontFamily="Inter Tight, sans-serif">
          Canary button locked.
        </text>
        <text x="460" y="134" textAnchor="middle" fill="#ece4d5" fontSize="11" fontFamily="Inter Tight, sans-serif">
          Rollout stages:
        </text>
        <text x="460" y="152" textAnchor="middle" fill="#e3b98f" fontSize="10" fontFamily="JetBrains Mono, monospace">
          0% -&gt; 5% -&gt; 25% -&gt; 100%
        </text>
        <text x="460" y="168" textAnchor="middle" fill="#ece4d5" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Auto-rollback on breach
        </text>
        <text x="16" y="202" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          Fault impact testing also simulates pause storms, chip errors, and router outages pre-release.
        </text>
      </svg>
    </div>
  );
}

function Slide10Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}>
      <svg
        viewBox="0 0 560 218"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Verified software checks today versus remaining live hardware validation steps"
      >
        <rect x="0" y="0" width="560" height="218" rx="6" fill="#2b221c" stroke="#635549" />
        <rect x="16" y="18" width="256" height="182" rx="5" fill="#3a2e26" stroke="#e3b98f" strokeWidth="1.5" />
        <text x="30" y="42" fill="#e3b98f" fontSize="11" fontFamily="JetBrains Mono, monospace">
          VERIFIED IN SOFTWARE TODAY
        </text>
        <text x="30" y="72" fill="#fbf8f2" fontSize="13" fontFamily="Inter Tight, sans-serif">
          • Authenticated API &amp; SQLite tests
        </text>
        <text x="30" y="98" fill="#fbf8f2" fontSize="13" fontFamily="Inter Tight, sans-serif">
          • Desktop &amp; mobile browser checks
        </text>
        <text x="30" y="124" fill="#fbf8f2" fontSize="13" fontFamily="Inter Tight, sans-serif">
          • Deterministic Python physics labs
        </text>
        <text x="30" y="150" fill="#fbf8f2" fontSize="13" fontFamily="Inter Tight, sans-serif">
          • Single-byte offline tamper check
        </text>
        <text x="30" y="182" fill="#ece4d5" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Deterministic math + receipt chain verified
        </text>

        <rect x="288" y="18" width="256" height="182" rx="5" fill="#3a2e26" stroke="#9b4019" strokeWidth="1.5" strokeDasharray="5 4" />
        <text x="302" y="42" fill="#e3b98f" fontSize="11" fontFamily="JetBrains Mono, monospace">
          STILL NEEDS LIVE HARDWARE
        </text>
        <text x="302" y="72" fill="#ece4d5" fontSize="13" fontFamily="Inter Tight, sans-serif">
          • Real AI chip profiler counters
        </text>
        <text x="302" y="98" fill="#ece4d5" fontSize="13" fontFamily="Inter Tight, sans-serif">
          • Live server network switch capture
        </text>
        <text x="302" y="124" fill="#ece4d5" fontSize="13" fontFamily="Inter Tight, sans-serif">
          • Human review sign-off on receipts
        </text>
        <rect x="302" y="144" width="228" height="44" rx="4" fill="#2b221c" stroke="#9b4019" />
        <text x="314" y="162" fill="#e3b98f" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Live cluster capture: NOT_RUN
        </text>
        <text x="314" y="178" fill="#e3b98f" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Calibration gate: within 15% error
        </text>
      </svg>
    </div>
  );
}

const SLIDES: DeckSlide[] = [
  {
    num: "01",
    shortLabel: "Coupled Request Path",
    eyebrow: "Coupled Request Path",
    title: "A fast AI chip still delivers slow replies when *memory, cables, and safety checks* stall.",
    dark: true,
    lead: "An AI response travels through model chips, prompt routers, server cables, 3D scene memory, robot video loops, and internal safety checks. Speeding up one stage leaves delays and failure risks in the rest.",
    visualTitle: "Total wait time across coupled physical stages",
    visualCaption:
      "Illustrative coupled breakdown showing why optimizing one stage alone cannot guarantee end-to-end speed.",
    renderVisual: Slide01Visual,
    points: [
      {
        label: "Coupled Physical Bottlenecks",
        detail:
          "Every slowdown traces to a physical limit: chip memory read speed, math speed, cable congestion, memory size, frame deadlines, or signal drift.",
      },
      {
        label: "Repeatable Pre-Flight Math",
        detail:
          "Deterministic Python physics labs compute wait time, cost, and safety margin on a standard computer before server hardware is rented.",
      },
      {
        label: "Strict Evidence Boundary",
        detail:
          "Math simulations test design tradeoffs, never live silicon. Real cluster logs remain required for hardware calibration.",
      },
    ],
    footerNote: "Prompt-to-Silicon OS · Architecture Briefing",
  },
  {
    num: "02",
    shortLabel: "Chip Memory Serving",
    eyebrow: "Language Model Serving",
    title: "A model that reads prompts quickly still stalls writing words when *memory read speed* runs out.",
    dark: false,
    lead: "Reading an input prompt uses chip math circuits heavily, while writing each output word forces the chip to re-read billions of stored model numbers from main memory.",
    visualTitle: "Math-limited prompt reading vs. memory-read-limited word output",
    visualCaption:
      "During word-by-word output, chip math units sit mostly idle waiting for model weights to stream from chip memory.",
    renderVisual: Slide02Visual,
    points: [
      {
        label: "Split Machine Pools",
        detail:
          "Running prompt reading and word writing on separate servers stops a single long prompt from freezing word output for other users.",
      },
      {
        label: "Fixed Memory Pages",
        detail:
          "Storing saved conversation memory in fixed 16-word blocks cuts wasted empty memory from over half down to single-digit percentages.",
      },
      {
        label: "Direct Disproof Test",
        detail:
          "This model fails if real chip counters show word-by-word wait scales with math clock speed instead of memory read speed.",
      },
    ],
    footerNote: "Language Model Serving · Chip Math vs. Memory Bandwidth",
  },
  {
    num: "03",
    shortLabel: "Small Model Routing",
    eyebrow: "Small Model Routing",
    title: "Running routine prompts on flagship models wastes *over 70% of serving spend*.",
    dark: false,
    lead: "Most everyday requests do not need the largest AI model. A fast confidence check routes routine prompts to a compressed compact model and reserves large clusters for genuinely hard questions.",
    visualTitle: "Confidence-checked prompt routing and cost comparison",
    visualCaption:
      "Routing 75% of routine requests to a compressed small model reduces total serving spend while protecting hard-task quality.",
    renderVisual: Slide03Visual,
    points: [
      {
        label: "4-Bit Weight Compression",
        detail:
          "Storing each model number in 4 bits instead of 16 shrinks a 7-billion-number model to roughly 4 gigabytes for edge or laptop deployment.",
      },
      {
        label: "Draft-and-Verify Speedup",
        detail:
          "A compact helper proposes several next words at once and the main model checks them together, producing more words per memory read.",
      },
      {
        label: "Dedicated vs. Pay-Per-Word",
        detail:
          "The break-even calculator finds the exact request rate where renting dedicated chips costs less than paying per output word.",
      },
    ],
    footerNote: "Small Model Routing · Cost & Quality Economics",
  },
  {
    num: "04",
    shortLabel: "Server Network Links",
    eyebrow: "Server-to-Server Network Links",
    title: "Copying saved memory only wins when *switch queues stay shallow*.",
    dark: false,
    lead: "Servers can copy saved conversation memory directly over high-speed cables instead of recomputing a long prompt from scratch. That shortcut only saves time if network switches stay uncongested.",
    visualTitle: "Direct server memory copy time vs. local recompute time",
    visualCaption:
      "Once switch queues fill and trigger pause frames, copying memory over the cable becomes slower than recomputing locally.",
    renderVisual: Slide04Visual,
    points: [
      {
        label: "Switch Pause Storms",
        detail:
          "When one busy receiver tells a switch to pause traffic, pauses spread backward and stall unrelated AI jobs sharing the same link.",
      },
      {
        label: "Early Queue Marking",
        detail:
          "Marking packets as soon as switch queues start to grow keeps network delay under one millisecond instead of letting buffers fill.",
      },
      {
        label: "Route Origin Checks",
        detail:
          "Verifying cryptographic route signatures at the network edge rejects forged address announcements before traffic leaves the cluster.",
      },
    ],
    footerNote: "Server Network Links · Queue Depth & Pause Prevention",
  },
  {
    num: "05",
    shortLabel: "Live 3D Scene RAM",
    eyebrow: "Live 3D Scene Updates",
    title: "Saving every camera frame into a live 3D map *guarantees an edge memory crash*.",
    dark: false,
    lead: "Robots and spatial cameras rebuild 3D rooms from live video. Saving every incoming frame fills edge memory until the program crashes; updating only regions where prediction disagrees with the camera keeps memory flat.",
    visualTitle: "Memory growth: keeping every frame vs. error-checked updates",
    visualCaption:
      "Selective render-error updates hold chip memory flat below the hardware ceiling during long camera streams.",
    renderVisual: Slide05Visual,
    points: [
      {
        label: "Bounded Scene Memory",
        detail:
          "Dropping redundant frames that match the current 3D map keeps memory usage flat instead of growing linearly with video length.",
      },
      {
        label: "Per-Frame Error Check",
        detail:
          "Comparing the rendered view against each live camera image catches newly moved objects immediately without rebuilding the whole room.",
      },
      {
        label: "Edge Hardware Ceiling",
        detail:
          "Holding scene memory inside the edge card ceiling prevents sudden out-of-memory crashes during physical operation.",
      },
    ],
    footerNote: "Live 3D Scene Updates · Coupled Embodied Simulator",
  },
  {
    num: "06",
    shortLabel: "Robot Video Control",
    eyebrow: "Robot & Vehicle Video Control",
    title: "Leaving *training-only video helpers* active breaks real-time robot deadlines.",
    dark: false,
    lead: "Robot models learn physical motion by predicting future video frames during training. Leaving that video-prediction branch active on the deployed robot wastes tens of milliseconds and misses 10-actions-per-second deadlines.",
    visualTitle: "Control-loop frame time before and after removing extra helpers",
    visualCaption:
      "Removing the training-only video generator cuts cycle time from 138 ms down to 72 ms, fitting inside the 100 ms limit.",
    renderVisual: Slide06Visual,
    points: [
      {
        label: "Hard Physical Deadlines",
        detail:
          "A robot or vehicle running at 10 control steps per second has exactly 100 milliseconds per step to read sensors and choose an action.",
      },
      {
        label: "Prune Before Deployment",
        detail:
          "Future-video prediction improves motion accuracy during training, but the deployed steering controller does not need generated pixels.",
      },
      {
        label: "Coupled Edge Budget",
        detail:
          "The embodied simulator checks both 3D scene memory and robot frame timing together so neither breaks the edge hardware budget.",
      },
    ],
    footerNote: "Robot & Vehicle Control · Coupled Budget Gate",
  },
  {
    num: "07",
    shortLabel: "Internal Safety Drift",
    eyebrow: "Inside-the-Model Safety Checks",
    title: "Frozen safety detectors go silent when training *rotates internal signals*.",
    dark: false,
    lead: "Teams often attach a frozen linear detector to a model's internal numbers to flag unsafe behavior. Under optimization pressure, the model rotates its internal signal nearly perpendicular to the detector—dropping its reading near zero while unsafe outputs continue.",
    visualTitle: "Internal signal rotation under training pressure",
    visualCaption:
      "After optimization updates against a frozen detector, the signal turns nearly perpendicular and evades detection.",
    renderVisual: Slide07Visual,
    points: [
      {
        label: "Fixed-Direction Blind Spot",
        detail:
          "A frozen linear detector reads along one direction; any signal rotated close to 90 degrees produces a near-zero reading.",
      },
      {
        label: "Causal Verification",
        detail:
          "Testing whether changing an internal feature actually changes the output separates real causal circuits from surface correlations.",
      },
      {
        label: "Automatic Release Lock",
        detail:
          "The pre-flight gate blocks rollout whenever simulated signal rotation exceeds the release drift threshold.",
      },
    ],
    footerNote: "Inside-the-Model Safety · Causal & Drift Verification",
  },
  {
    num: "08",
    shortLabel: "Linked Hash Receipts",
    eyebrow: "Tamper-Proof Receipt Ledger",
    title: "Every calculation stamps a *linked SHA-256 receipt* that catches one-byte edits.",
    dark: true,
    lead: "Every simulation run records its exact inputs, deterministic outputs, and the cryptographic fingerprint of the previous entry in a durable SQLite database. Changing even one character breaks verification immediately.",
    visualTitle: "Linked SHA-256 receipt chain and 1-byte tamper detection",
    visualCaption:
      "An offline zero-dependency verifier checks every link in the exported JSON bundle and reports the first broken index.",
    renderVisual: Slide08Visual,
    points: [
      {
        label: "Exact Reproducibility",
        detail:
          "Running identical inputs always yields identical input and output hashes, eliminating silent post-hoc number edits.",
      },
      {
        label: "Single-Byte Detection",
        detail:
          "Mutating a single digit at index 1 immediately flags first_broken_index = 1 both in the web vault and in the offline verifier.",
      },
      {
        label: "Persistent Audit Trail",
        detail:
          "Every calculation, release verdict, fault test, and rollback writes to SQLite Write-Ahead Log storage with zero silent overwrites.",
      },
    ],
    footerNote: "Evidence Vault · Offline SHA-256 Verification",
  },
  {
    num: "09",
    shortLabel: "Pre-Flight Gate",
    eyebrow: "Pre-Flight Gate & Rollback",
    title: "Mandatory release checks block unsafe builds *before* live traffic moves.",
    dark: false,
    lead: "Before any architecture change ships, the pre-flight gate verifies every coupled system invariant together and fault testing measures cross-layer failure impact—locking rollout launch if any single check fails.",
    visualTitle: "Pre-flight release gate scorecard and staged rollout",
    visualCaption:
      "Passing builds advance through 0%, 5%, 25%, and 100% traffic stages with automatic rollback on any metric breach.",
    renderVisual: Slide09Visual,
    points: [
      {
        label: "Mandatory Release Invariants",
        detail:
          "Serving wait limits, server network queues, 3D and robot budgets, safety detector drift, and receipt chain integrity must all pass.",
      },
      {
        label: "Cross-Layer Fault Checks",
        detail:
          "Simulated switch pause storms, chip memory errors, router failures, 3D memory leaks, unpruned robot models, and safety evasion test recovery.",
      },
      {
        label: "Automatic Canary Rollback",
        detail:
          "During staged rollouts, any wait-time or drop-rate breach reverts traffic immediately and logs an incident report.",
      },
    ],
    footerNote: "Pre-Flight Gate · Staged Rollout · Fault Testing",
  },
  {
    num: "10",
    shortLabel: "Verified vs. Next",
    eyebrow: "Verification & Hardware Boundary",
    title: "Software suites are *verified today*; live cluster calibration comes next.",
    dark: true,
    lead: "Automated tests prove our math, APIs, and hash chains work reliably. They never replace measurements taken on real AI chips, real network switches, or independent human review.",
    visualTitle: "Software verification status vs. unrun live hardware gates",
    visualCaption:
      "Every unrun hardware measurement remains explicitly marked NOT_RUN until operator-owned cluster logs are ingested.",
    renderVisual: Slide10Visual,
    points: [
      {
        label: "Capture Live Chip Logs",
        detail:
          "Run capture_vllm_trace.py and capture_dcgm_nic.py on real server chips to compare predicted wait times against measured logs.",
      },
      {
        label: "Capture Switch Queues",
        detail:
          "Record real server-to-server network pause counts and tail transfer times under heavy load to calibrate network equations.",
      },
      {
        label: "Complete Human Review",
        detail:
          "Record Accept, Revise, or Reject sign-off in /evidence once measured prediction errors stay within the 15% tolerance band.",
      },
    ],
    footerNote: "Use ← / → keys to navigate or Print / Save PDF",
  },
];

function SlideArticle({
  slide,
  isInteractive,
}: {
  slide: DeckSlide;
  isInteractive: boolean;
}) {
  return (
    <article
      className={`deck-card ${slide.dark ? "dark-slide" : ""}`}
      data-testid={isInteractive ? "deck-active-slide" : undefined}
    >
      <div>
        <p className="eyebrow">{slide.eyebrow}</p>
        <h2 style={{ marginTop: 10, maxWidth: "26ch" }}>
          <Accent text={slide.title} />
        </h2>
        <p
          style={{
            fontSize: 17,
            maxWidth: "68ch",
            marginTop: 12,
            color: slide.dark ? "#ece4d5" : "#5e5045",
          }}
        >
          {slide.lead}
        </p>

        <figure
          style={{
            margin: "22px 0 0",
            padding: 14,
            borderRadius: 6,
            border: `1px solid ${slide.dark ? "#635549" : "#dccfba"}`,
            background: slide.dark ? "rgba(251, 248, 242, 0.04)" : "#fbf8f2",
          }}
        >
          {(slide.num === "01" || slide.num === "08" || slide.num === "09") && (
            <img
              src={
                slide.num === "01"
                  ? "/assets/pts_six_layer_stack_25d.jpg"
                  : slide.num === "08"
                    ? "/assets/pts_prod_security_arch_25d.jpg"
                    : "/assets/pts_preflight_rollback_25d.jpg"
              }
              alt={
                slide.num === "01"
                  ? "Six connected physical AI computing layers from GPU chip memory to safety verification"
                  : slide.num === "08"
                    ? "Locked-down production deployment boundary and linked hash database"
                    : "Pre-flight verification pillars feeding staged rollout tiers with automatic rollback"
              }
              style={{
                width: "100%",
                maxHeight: 240,
                objectFit: "cover",
                display: "block",
                borderRadius: 4,
                marginBottom: 12,
                border: `1px solid ${slide.dark ? "#635549" : "#dccfba"}`,
              }}
            />
          )}
          <div style={{ width: "100%", overflow: "hidden" }}>{slide.renderVisual()}</div>
          <figcaption
            className="mono"
            style={{
              fontSize: 14,
              marginTop: 10,
              color: slide.dark ? "#e3b98f" : "#5e5045",
            }}
          >
            {slide.visualTitle} — {slide.visualCaption}
          </figcaption>
        </figure>

        <div className="grid g3" style={{ marginTop: 24 }}>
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
                  fontSize: 19,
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
        <span className="mono" style={{ fontSize: 14 }}>
          {slide.footerNote}
        </span>
        <span className="mono" style={{ fontSize: 14 }}>
          {slide.num} / 10
        </span>
      </div>
    </article>
  );
}

export default function ArchitectureDeckPage() {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        setIdx((i) => Math.min(SLIDES.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        setIdx((i) => Math.max(0, i - 1));
      } else if (e.key === "Home") {
        setIdx(0);
      } else if (e.key === "End") {
        setIdx(SLIDES.length - 1);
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
              <p className="eyebrow">Executive Architecture Briefing</p>
              <h1 style={{ marginTop: 8 }}>
                <Accent text="Every AI request hits *hard physical limits* across silicon, cables, and safety." />
              </h1>
              <p className="lead">
                An architecture briefing tracing wait time, serving cost, memory ceilings, and
                safety drift from chip memory to production rollout. Navigate with arrow keys or
                print to PDF.
              </p>
            </div>
            <TitleBlock
              sheet="ARCHITECTURE BRIEF"
              title="Prompt-to-Silicon OS"
              rev="2026"
              date="2026-12"
              status="PRE-FLIGHT SIM"
              dark
            />
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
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
                  title={s.shortLabel}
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
                Print / Save PDF
              </button>
            </div>
          </div>

          <div className="no-print">
            <SlideArticle slide={slide} isInteractive />
          </div>

          <div className="deck-print-all" style={{ display: "none" }}>
            {SLIDES.map((s) => (
              <SlideArticle key={s.num} slide={s} isInteractive={false} />
            ))}
          </div>

          <p
            className="mono"
            style={{
              marginTop: 20,
              fontSize: 14,
              color: "var(--mute)",
              borderTop: "1px solid var(--line)",
              paddingTop: 12,
            }}
          >
            Colophon: review_status: &quot;draft_awaiting_meaning_review&quot; · hardware_validated: false · claims_allowed: false
          </p>
        </div>
      </section>
    </>
  );
}
