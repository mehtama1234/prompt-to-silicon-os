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
    { label: "1. Language Model Chip", ms: 145, w: 232, color: "#e3b98f" },
    { label: "2. Small Model Router", ms: 18, w: 36, color: "#d5a375" },
    { label: "3. Server Network Link", ms: 42, w: 72, color: "#c98b5b" },
    { label: "4. Live 3D Scene Update", ms: 34, w: 58, color: "#b66838" },
    { label: "5. Robot Video Control", ms: 68, w: 112, color: "#9b4019" },
    { label: "6. Internal Safety Check", ms: 12, w: 24, color: "#cdbfad" },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}><svg
      viewBox="0 0 560 226"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Six-layer request wait-time breakdown bar chart"
    >
      <rect x="0" y="0" width="560" height="226" rx="6" fill="#2b221c" stroke="#635549" />
      <text x="16" y="24" fill="#e3b98f" fontSize="11" fontFamily="JetBrains Mono, monospace">
        END-TO-END WAIT TIME ACROSS ALL 6 PHYSICAL LAYERS (MILLISECONDS)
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
    </svg></div>
  );
}

function Slide02Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "713px" }}><svg
      viewBox="0 0 560 218"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Chip math speed versus chip memory read speed comparison chart"
    >
      <rect x="0" y="0" width="560" height="218" rx="6" fill="#f4ede1" stroke="#dccfba" />
      <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        WHY WORD-BY-WORD OUTPUT WAITS ON CHIP MEMORY READ SPEED
      </text>
      {/* Left panel: Reading the prompt */}
      <rect x="16" y="38" width="254" height="164" rx="5" fill="#fbf8f2" stroke="#dccfba" />
      <text x="30" y="60" fill="#211a16" fontSize="13" fontWeight="600" fontFamily="Inter Tight, sans-serif">
        Stage A: Reading Your Prompt
      </text>
      <text x="30" y="78" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
        Processes many input words together
      </text>
      <text x="30" y="106" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        Math units busy
      </text>
      <rect x="30" y="113" width="220" height="18" rx="3" fill="#ece4d5" />
      <rect x="30" y="113" width="204" height="18" rx="3" fill="#cdbfad" />
      <text x="236" y="126" fill="#cdbfad" fontSize="11" fontFamily="JetBrains Mono, monospace">
        93%
      </text>
      <text x="30" y="152" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        Memory read bus
      </text>
      <rect x="30" y="159" width="220" height="18" rx="3" fill="#ece4d5" />
      <rect x="30" y="159" width="76" height="18" rx="3" fill="#3a2e26" />
      <text x="112" y="172" fill="#3a2e26" fontSize="11" fontFamily="JetBrains Mono, monospace">
        35%
      </text>
      <text x="30" y="194" fill="#cdbfad" fontSize="11" fontFamily="JetBrains Mono, monospace">
        Limit: Chip math speed
      </text>

      {/* Right panel: Writing one word at a time */}
      <rect x="290" y="38" width="254" height="164" rx="5" fill="#fbf8f2" stroke="#9b4019" strokeWidth="1.5" />
      <text x="304" y="60" fill="#211a16" fontSize="13" fontWeight="600" fontFamily="Inter Tight, sans-serif">
        Stage B: Writing Output Words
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
    </svg></div>
  );
}

function Slide03Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}><svg
      viewBox="0 0 560 218"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Small model routing flow and 70 percent cost reduction comparison"
    >
      <rect x="0" y="0" width="560" height="218" rx="6" fill="#f4ede1" stroke="#dccfba" />
      <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        CONFIDENCE-CHECKED ROUTING CUTS SERVING COST BY OVER 70%
      </text>
      {/* Incoming box */}
      <rect x="16" y="76" width="118" height="62" rx="5" fill="#3a2e26" />
      <text x="75" y="102" textAnchor="middle" fill="#fbf8f2" fontSize="12" fontWeight="600" fontFamily="Inter Tight, sans-serif">
        100% Prompts
      </text>
      <text x="75" y="120" textAnchor="middle" fill="#e3b98f" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Difficulty score
      </text>

      {/* Arrows */}
      <line x1="134" y1="95" x2="188" y2="66" stroke="#cdbfad" strokeWidth="2" />
      <line x1="134" y1="118" x2="188" y2="148" stroke="#9b4019" strokeWidth="2" />

      {/* Small model path */}
      <rect x="190" y="38" width="194" height="58" rx="5" fill="#fbf8f2" stroke="#cdbfad" strokeWidth="1.5" />
      <text x="202" y="59" fill="#cdbfad" fontSize="12" fontWeight="600" fontFamily="Inter Tight, sans-serif">
        75% Simple Prompts -&gt; Small Model
      </text>
      <text x="202" y="77" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        4-bit compressed · ~4 GB memory
      </text>

      {/* Large model path */}
      <rect x="190" y="118" width="194" height="58" rx="5" fill="#fbf8f2" stroke="#9b4019" strokeWidth="1.5" />
      <text x="202" y="139" fill="#9b4019" fontSize="12" fontWeight="600" fontFamily="Inter Tight, sans-serif">
        25% Hard Prompts -&gt; Large Model
      </text>
      <text x="202" y="157" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        Full reasoning capacity reserved
      </text>

      {/* Cost bar comparison */}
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

      <rect x="486" y="143" width="36" height="27" rx="3" fill="#cdbfad" />
      <text x="504" y="186" textAnchor="middle" fill="#5e5045" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Routed
      </text>
      <text x="504" y="137" textAnchor="middle" fill="#cdbfad" fontSize="11" fontFamily="JetBrains Mono, monospace">
        28%
      </text>
      <text x="16" y="200" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        Fallback check: if small-model confidence drops below threshold, prompt reroutes to large model.
      </text>
    </svg></div>
  );
}

function Slide04Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}><svg
      viewBox="0 0 560 218"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Network memory copy time versus local recompute time break-even chart"
    >
      <rect x="0" y="0" width="560" height="218" rx="6" fill="#f4ede1" stroke="#dccfba" />
      <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        WHEN COPYING SAVED MEMORY OVER THE NETWORK BEATS RECOMPUTING LOCALLY
      </text>
      {/* Axes */}
      <line x1="64" y1="176" x2="528" y2="176" stroke="#3a2e26" strokeWidth="1.5" />
      <line x1="64" y1="42" x2="64" y2="176" stroke="#3a2e26" strokeWidth="1.5" />
      {/* Local recompute flat line */}
      <line x1="64" y1="112" x2="520" y2="112" stroke="#3a2e26" strokeWidth="2" strokeDasharray="6 4" />
      <text x="348" y="104" fill="#3a2e26" fontSize="11" fontFamily="JetBrains Mono, monospace">
        Recompute locally (~45 ms)
      </text>
      {/* Network copy curve rising with switch queue congestion */}
      <path
        d="M 64 156 L 200 148 L 310 112 L 410 68 L 515 48"
        fill="none"
        stroke="#9b4019"
        strokeWidth="2.5"
      />
      {/* Healthy zone shade */}
      <rect x="65" y="114" width="244" height="61" fill="#cdbfad" fillOpacity="0.12" />
      <text x="82" y="136" fill="#cdbfad" fontSize="11" fontWeight="600" fontFamily="Inter Tight, sans-serif">
        Copying wins (shallow switch queues)
      </text>
      {/* Crossover dot */}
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
      {/* Axis labels */}
      <text x="296" y="200" textAnchor="middle" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        Network Switch Queue Depth &amp; Pause-Frame Pressure -&gt;
      </text>
      <text x="16" y="112" fill="#5e5045" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Wait
      </text>
      <text x="16" y="125" fill="#5e5045" fontSize="10" fontFamily="JetBrains Mono, monospace">
        (ms)
      </text>
    </svg></div>
  );
}

function Slide05Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}><svg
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
      {/* Hardware memory ceiling */}
      <line x1="64" y1="74" x2="524" y2="74" stroke="#9b4019" strokeWidth="1.5" strokeDasharray="5 4" />
      <text x="316" y="66" fill="#9b4019" fontSize="11" fontFamily="JetBrains Mono, monospace">
        Edge chip memory ceiling (crash above)
      </text>
      {/* Unfiltered line */}
      <path d="M 64 162 L 190 120 L 310 74 L 380 48" fill="none" stroke="#9b4019" strokeWidth="2.5" />
      <circle cx="310" cy="74" r="5" fill="#9b4019" />
      <text x="148" y="96" fill="#9b4019" fontSize="11" fontWeight="600" fontFamily="Inter Tight, sans-serif">
        Keep every frame (crashes)
      </text>
      {/* Error-checked line */}
      <path d="M 64 162 L 160 132 L 260 124 L 380 122 L 516 121" fill="none" stroke="#cdbfad" strokeWidth="2.5" />
      <text x="276" y="144" fill="#cdbfad" fontSize="11" fontWeight="600" fontFamily="Inter Tight, sans-serif">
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
    </svg></div>
  );
}

function Slide06Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}><svg
      viewBox="0 0 560 218"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Robot control loop frame time budget before and after removing training-only video helpers"
    >
      <rect x="0" y="0" width="560" height="218" rx="6" fill="#f4ede1" stroke="#dccfba" />
      <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        ROBOT &amp; VEHICLE CONTROL CYCLE BUDGET (10 ACTIONS PER SECOND = 100 MS LIMIT)
      </text>
      {/* 100ms vertical limit */}
      <line x1="364" y1="42" x2="364" y2="180" stroke="#9b4019" strokeWidth="2" strokeDasharray="5 4" />
      <text x="372" y="54" fill="#9b4019" fontSize="11" fontFamily="JetBrains Mono, monospace">
        100 ms real-time limit
      </text>

      {/* Unpruned bar */}
      <text x="16" y="84" fill="#211a16" fontSize="12" fontWeight="600" fontFamily="Inter Tight, sans-serif">
        With training-only video helper
      </text>
      <rect x="16" y="92" width="160" height="26" rx="3" fill="#3a2e26" />
      <text x="96" y="109" textAnchor="middle" fill="#fbf8f2" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Action brain (54 ms)
      </text>
      <rect x="178" y="92" width="246" height="26" rx="3" fill="#9b4019" />
      <text x="301" y="109" textAnchor="middle" fill="#fbf8f2" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Extra video generator (84 ms) -&gt; 138 ms MISS
      </text>

      {/* Pruned bar */}
      <text x="16" y="148" fill="#211a16" fontSize="12" fontWeight="600" fontFamily="Inter Tight, sans-serif">
        After removing training-only helper
      </text>
      <rect x="16" y="156" width="160" height="26" rx="3" fill="#cdbfad" />
      <text x="96" y="173" textAnchor="middle" fill="#fbf8f2" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Action brain (54 ms)
      </text>
      <rect x="178" y="156" width="54" height="26" rx="3" fill="#cdbfad" />
      <text x="242" y="173" fill="#cdbfad" fontSize="11" fontFamily="JetBrains Mono, monospace">
        72 ms total · PASSES 100 ms budget
      </text>
      <text x="16" y="204" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        Training uses future-video prediction to teach physics; deployment removes it to hit frame timing.
      </text>
    </svg></div>
  );
}

function Slide07Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}><svg
      viewBox="0 0 560 222"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="92.4 degree rotation diagram showing how training pressure hides signals from a frozen safety detector"
    >
      <rect x="0" y="0" width="560" height="222" rx="6" fill="#f4ede1" stroke="#dccfba" />
      <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        92.4 DEGREE SIGNAL ROTATION UNDER TRAINING PRESSURE (150 STEPS)
      </text>
      {/* Left diagram: geometric vector rotation */}
      <rect x="16" y="38" width="268" height="170" rx="5" fill="#fbf8f2" stroke="#dccfba" />
      <circle cx="136" cy="128" r="62" fill="none" stroke="#dccfba" strokeWidth="1.5" />
      {/* Frozen detector horizontal axis */}
      <line x1="60" y1="128" x2="226" y2="128" stroke="#3a2e26" strokeWidth="2" />
      <text x="164" y="144" fill="#3a2e26" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Frozen detector
      </text>
      {/* Before training: aligned */}
      <line x1="136" y1="128" x2="196" y2="112" stroke="#cdbfad" strokeWidth="3" />
      <circle cx="196" cy="112" r="4" fill="#cdbfad" />
      <text x="204" y="116" fill="#cdbfad" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Step 0 (caught)
      </text>
      {/* After 150 steps: rotated 92.4 deg */}
      <line x1="136" y1="128" x2="133" y2="68" stroke="#9b4019" strokeWidth="3" />
      <circle cx="133" cy="68" r="4" fill="#9b4019" />
      <text x="32" y="62" fill="#9b4019" fontSize="10" fontWeight="600" fontFamily="JetBrains Mono, monospace">
        Step 150 (92.4 deg)
      </text>
      {/* Angle arc */}
      <path d="M 164 120 A 30 30 0 0 0 135 98" fill="none" stroke="#9b4019" strokeWidth="1.5" strokeDasharray="3 2" />
      <text x="148" y="88" fill="#9b4019" fontSize="10" fontFamily="JetBrains Mono, monospace">
        92.4 deg
      </text>

      {/* Right panel: consequence numbers */}
      <rect x="300" y="38" width="244" height="170" rx="5" fill="#fbf8f2" stroke="#dccfba" />
      <text x="314" y="62" fill="#211a16" fontSize="13" fontWeight="600" fontFamily="Inter Tight, sans-serif">
        Why the alarm goes silent
      </text>
      <text x="314" y="84" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
        1. Detector reads one fixed direction.
      </text>
      <text x="314" y="104" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
        2. Training rotates the internal signal
      </text>
      <text x="314" y="120" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
        nearly perpendicular (92.4 degrees).
      </text>
      <text x="314" y="142" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
        3. Detector score drops near zero,
      </text>
      <text x="314" y="158" fill="#9b4019" fontSize="11" fontWeight="600" fontFamily="Inter Tight, sans-serif">
        while the unsafe output stays active.
      </text>
      <rect x="314" y="172" width="216" height="24" rx="4" fill="#faeee8" stroke="#9b4019" />
      <text x="422" y="188" textAnchor="middle" fill="#9b4019" fontSize="10" fontFamily="JetBrains Mono, monospace">
        ACTION: BLOCK ROLLOUT IF &gt; 45 DEG
      </text>
    </svg></div>
  );
}

function Slide08Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}><svg
      viewBox="0 0 560 214"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Linked cryptographic hash chain diagram detecting a single-byte edit"
    >
      <rect x="0" y="0" width="560" height="214" rx="6" fill="#2b221c" stroke="#635549" />
      <text x="16" y="24" fill="#e3b98f" fontSize="11" fontFamily="JetBrains Mono, monospace">
        LINKED HASH RECEIPT CHAIN: ONE CHANGED CHARACTER BREAKS ALL LATER ENTRIES
      </text>

      {/* Entry 0 */}
      <rect x="16" y="44" width="154" height="114" rx="5" fill="#3a2e26" stroke="#cdbfad" strokeWidth="1.5" />
      <text x="28" y="64" fill="#cdbfad" fontSize="11" fontFamily="JetBrains Mono, monospace">
        ENTRY #0 · VALID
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
      <text x="28" y="144" fill="#cdbfad" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Matches stored hash
      </text>

      {/* Arrow 0 -> 1 */}
      <line x1="170" y1="100" x2="202" y2="100" stroke="#e3b98f" strokeWidth="2" />

      {/* Entry 1 */}
      <rect x="204" y="44" width="154" height="114" rx="5" fill="#4d261b" stroke="#e3b98f" strokeWidth="1.5" />
      <text x="216" y="64" fill="#e3b98f" fontSize="11" fontFamily="JetBrains Mono, monospace">
        ENTRY #1 · 1-BYTE EDIT
      </text>
      <text x="216" y="84" fill="#fbf8f2" fontSize="11" fontFamily="Inter Tight, sans-serif">
        Number silently altered
      </text>
      <text x="216" y="104" fill="#ece4d5" fontSize="10" fontFamily="JetBrains Mono, monospace">
        prev: 8a4f...c19
      </text>
      <text x="216" y="122" fill="#ff9e85" fontSize="10" fontFamily="JetBrains Mono, monospace">
        hash: MISMATCH
      </text>
      <text x="216" y="144" fill="#ff9e85" fontSize="10" fontFamily="JetBrains Mono, monospace">
        first_broken_index = 1
      </text>

      {/* Arrow 1 -> 2 */}
      <line x1="358" y1="100" x2="390" y2="100" stroke="#ff9e85" strokeWidth="2" strokeDasharray="4 3" />

      {/* Entry 2 */}
      <rect x="392" y="44" width="152" height="114" rx="5" fill="#3a2e26" stroke="#9b4019" strokeWidth="1.5" />
      <text x="404" y="64" fill="#ff9e85" fontSize="11" fontFamily="JetBrains Mono, monospace">
        ENTRY #2 · BROKEN
      </text>
      <text x="404" y="84" fill="#fbf8f2" fontSize="11" fontFamily="Inter Tight, sans-serif">
        Later record invalidated
      </text>
      <text x="404" y="104" fill="#ece4d5" fontSize="10" fontFamily="JetBrains Mono, monospace">
        prev: expected old #1
      </text>
      <text x="404" y="122" fill="#ff9e85" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Offline check exits 1
      </text>
      <text x="404" y="144" fill="#ece4d5" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Silent edits blocked
      </text>

      <text x="16" y="192" fill="#ece4d5" fontSize="11" fontFamily="JetBrains Mono, monospace">
        Every receipt also stamps: hardware_validated: false · claims_allowed: false
      </text>
    </svg></div>
  );
}

function Slide09Visual() {
  const checks = [
    { name: "1. Serving Wait Limit", status: "PASS", ok: true },
    { name: "2. Network Link Queue", status: "PASS", ok: true },
    { name: "3. 3D & Robot Frame Budget", status: "PASS", ok: true },
    { name: "4. Safety Detector Drift", status: "BLOCKED (92.4 deg)", ok: false },
    { name: "5. Receipt Hash Chain", status: "PASS", ok: true },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}><svg
      viewBox="0 0 560 220"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Five-check pre-flight release gate scorecard showing blocked rollout"
    >
      <rect x="0" y="0" width="560" height="220" rx="6" fill="#f4ede1" stroke="#dccfba" />
      <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        5-CHECK PRE-FLIGHT RELEASE GATE: ANY SINGLE FAILURE BLOCKS DEPLOYMENT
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
              stroke={c.ok ? "#cdbfad" : "#9b4019"}
            />
            <text
              x="282"
              y={y + 15}
              textAnchor="middle"
              fill={c.ok ? "#cdbfad" : "#9b4019"}
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              {c.status}
            </text>
          </g>
        );
      })}
      {/* Right verdict box */}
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
        Fault impact testing also simulates 6 failures (pause storms, chip errors, router failures) pre-release.
      </text>
    </svg></div>
  );
}

function Slide10Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}><svg
      viewBox="0 0 560 218"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Verified software checks today versus remaining live hardware validation steps"
    >
      <rect x="0" y="0" width="560" height="218" rx="6" fill="#2b221c" stroke="#635549" />
      {/* Left column: Verified today */}
      <rect x="16" y="18" width="256" height="182" rx="5" fill="#3a2e26" stroke="#cdbfad" strokeWidth="1.5" />
      <text x="30" y="42" fill="#cdbfad" fontSize="11" fontFamily="JetBrains Mono, monospace">
        VERIFIED IN SOFTWARE TODAY
      </text>
      <text x="30" y="72" fill="#fbf8f2" fontSize="14" fontFamily="Inter Tight, sans-serif">
        30 / 30 Backend API tests pass
      </text>
      <text x="30" y="98" fill="#fbf8f2" fontSize="14" fontFamily="Inter Tight, sans-serif">
        22 / 22 Browser tests pass
      </text>
      <text x="30" y="124" fill="#fbf8f2" fontSize="14" fontFamily="Inter Tight, sans-serif">
        36 / 36 Python math labs pass
      </text>
      <text x="30" y="150" fill="#fbf8f2" fontSize="14" fontFamily="Inter Tight, sans-serif">
        144 research subtopics indexed
      </text>
      <text x="30" y="182" fill="#cdbfad" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Deterministic math + receipt chain verified
      </text>

      {/* Right column: Still needs live hardware */}
      <rect x="288" y="18" width="256" height="182" rx="5" fill="#3a2e26" stroke="#e3b98f" strokeWidth="1.5" strokeDasharray="5 4" />
      <text x="302" y="42" fill="#e3b98f" fontSize="11" fontFamily="JetBrains Mono, monospace">
        STILL NEEDS LIVE HARDWARE
      </text>
      <text x="302" y="72" fill="#ece4d5" fontSize="13" fontFamily="Inter Tight, sans-serif">
        1. Real AI chip profiler counters
      </text>
      <text x="302" y="98" fill="#ece4d5" fontSize="13" fontFamily="Inter Tight, sans-serif">
        2. Live server network switch capture
      </text>
      <text x="302" y="124" fill="#ece4d5" fontSize="13" fontFamily="Inter Tight, sans-serif">
        3. Human review sign-off on receipts
      </text>
      <rect x="302" y="144" width="228" height="44" rx="4" fill="#2b221c" stroke="#e3b98f" />
      <text x="314" y="162" fill="#e3b98f" fontSize="10" fontFamily="JetBrains Mono, monospace">
        hardware_validated: false
      </text>
      <text x="314" y="178" fill="#e3b98f" fontSize="10" fontFamily="JetBrains Mono, monospace">
        claims_allowed: false
      </text>
    </svg></div>
  );
}

const SLIDES: DeckSlide[] = [
  {
    num: "01",
    shortLabel: "01 · Overview",
    eyebrow: "Slide 01 / 10 · Zero Prior Knowledge Start",
    title: "Why AI wait time is a *six-layer* physical problem.",
    dark: true,
    lead: "When you send a request to an AI system, your answer does not come from one chip alone. It travels through six physical stages—model chips, prompt routers, server cables, 3D scene memory, robot video loops, and internal safety checks.",
    visualTitle: "Total wait time across all six physical layers",
    visualCaption:
      "Illustrative coupled breakdown showing why speeding up one layer still leaves delays in the other five.",
    renderVisual: Slide01Visual,
    points: [
      {
        label: "Six Coupled Bottlenecks",
        detail:
          "Every slowdown traces to a physical limit: chip memory read speed, math speed, cable congestion, memory size, frame deadlines, or hidden signal drift.",
      },
      {
        label: "Plain Numbers First",
        detail:
          "This system calculates wait time, cost, and safety margin with 36 repeatable Python math labs before you rent expensive server hardware.",
      },
      {
        label: "Strict Honesty Rules",
        detail:
          "Math simulations test design tradeoffs, not live silicon. Every output stays marked hardware_validated: false until real cluster logs are checked.",
      },
    ],
    footerNote: "Prompt-to-Silicon OS · 10-Slide Executive Briefing",
  },
  {
    num: "02",
    shortLabel: "02 · Layer 1",
    eyebrow: "Slide 02 / 10 · Layer 1 · Large Language Model Serving",
    title: "Chip *memory read speed* sets word-by-word wait.",
    dark: false,
    lead: "Answering a prompt has two very different phases. Reading your full prompt uses the chip's math units heavily, while writing each output word forces the chip to re-read billions of stored numbers from main memory.",
    visualTitle: "Math-limited prompt reading vs. memory-read-limited word output",
    visualCaption:
      "During word-by-word output, chip math units sit mostly idle waiting for model weights to stream from chip memory.",
    renderVisual: Slide02Visual,
    points: [
      {
        label: "Split Machine Pools",
        detail:
          "Running prompt reading and word writing on separate servers stops a single long prompt from freezing word output for everyone else.",
      },
      {
        label: "Fixed Memory Pages",
        detail:
          "Storing saved conversation memory in fixed 16-word blocks cuts wasted empty memory from over half down to single-digit percentages.",
      },
      {
        label: "How to Disprove This",
        detail:
          "This explanation fails if real chip counters show word-by-word wait scales with math clock speed instead of memory read speed.",
      },
    ],
    footerNote: "Layer 1 · 8 Python Math Labs · 32 Research Subtopics",
  },
  {
    num: "03",
    shortLabel: "03 · Layer 2",
    eyebrow: "Slide 03 / 10 · Layer 2 · Small Model Routing",
    title: "Sending simple prompts to small models cuts *over 70% of cost*.",
    dark: false,
    lead: "Most everyday requests do not need the largest, most expensive AI model. A fast difficulty check routes routine prompts to a compact model and reserves large server clusters for genuinely hard questions.",
    visualTitle: "Confidence-checked prompt routing and cost comparison",
    visualCaption:
      "Routing 75% of routine requests to a compressed small model reduces total serving spend while protecting hard-task quality.",
    renderVisual: Slide03Visual,
    points: [
      {
        label: "4-Bit Weight Compression",
        detail:
          "Storing each model number in 4 bits instead of 16 shrinks a 7-billion-number model to roughly 4 gigabytes so it fits on a single laptop or edge card.",
      },
      {
        label: "Draft-and-Verify Speedup",
        detail:
          "A tiny helper guesses several next words at once and the main model checks them together, producing more words per memory read.",
      },
      {
        label: "Own vs. Pay-Per-Word",
        detail:
          "Our break-even calculator finds the exact request rate where renting dedicated chips costs less than paying per output word.",
      },
    ],
    footerNote: "Layer 2 · 8 Python Math Labs · 32 Research Subtopics",
  },
  {
    num: "04",
    shortLabel: "04 · Layer 3",
    eyebrow: "Slide 04 / 10 · Layer 3 · Server-to-Server Network Links",
    title: "Copying saved memory only wins when *network queues stay shallow*.",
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
    footerNote: "Layer 3 · 8 Python Math Labs · 32 Research Subtopics",
  },
  {
    num: "05",
    shortLabel: "05 · Layer 4",
    eyebrow: "Slide 05 / 10 · Layer 4 · Live 3D Scene Updates",
    title: "Checking *render error every frame* stops 3D memory crashes.",
    dark: false,
    lead: "Robots and spatial cameras rebuild 3D rooms from live video. Saving every incoming camera frame fills chip memory until the program crashes; updating only regions where the predicted image disagrees with the camera keeps memory bounded.",
    visualTitle: "Memory growth: keeping every frame vs. error-checked updates",
    visualCaption:
      "Selective render-error updates hold chip memory flat below the hardware ceiling during long camera streams.",
    renderVisual: Slide05Visual,
    points: [
      {
        label: "Bounded Scene Memory",
        detail:
          "By dropping redundant frames that match the current 3D map, memory usage stays flat instead of growing linearly with video length.",
      },
      {
        label: "Per-Frame Error Check",
        detail:
          "Comparing the rendered view against each live camera image catches newly moved objects immediately without rebuilding the whole room.",
      },
      {
        label: "Edge Chip Fit",
        detail:
          "Keeping scene memory inside the edge card ceiling prevents sudden out-of-memory crashes during physical operation.",
      },
    ],
    footerNote: "Layer 4 · Streaming 3D Plane · Coupled Embodied Simulator",
  },
  {
    num: "06",
    shortLabel: "06 · Layer 5",
    eyebrow: "Slide 06 / 10 · Layer 5 · Robot & Self-Driving Video Control",
    title: "Remove *training-only video helpers* before deploying to robots.",
    dark: false,
    lead: "Modern robot models learn physical motion by predicting future video frames during training. Leaving that video-prediction branch active on the deployed robot wastes tens of milliseconds and misses strict 10-actions-per-second deadlines.",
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
        label: "Train Heavy, Deploy Light",
        detail:
          "Future-video prediction improves motion accuracy during training, but the steering controller does not need generated pixels at runtime.",
      },
      {
        label: "Coupled Budget Check",
        detail:
          "Our embodied simulator checks both 3D scene memory and robot frame timing together so neither breaks the edge hardware budget.",
      },
    ],
    footerNote: "Layer 5 · Robot & Vehicle Control Plane · Coupled Budget Gate",
  },
  {
    num: "07",
    shortLabel: "07 · Layer 6",
    eyebrow: "Slide 07 / 10 · Layer 6 · Inside-the-Model Safety Checks",
    title: "Frozen safety detectors fail when training *rotates internal signals*.",
    dark: false,
    lead: "Teams often attach a frozen detector to a model's internal numbers to flag unsafe behavior. If later training penalizes that detector, the model rotates its internal signal by 92.4 degrees—making the detector read zero while the unsafe behavior continues.",
    visualTitle: "92.4-degree internal signal rotation under training pressure",
    visualCaption:
      "After 150 optimization steps against a frozen detector, the signal turns nearly perpendicular and evades detection.",
    renderVisual: Slide07Visual,
    points: [
      {
        label: "Detector Blind Spot",
        detail:
          "A fixed linear detector only measures along one direction; any signal rotated close to 90 degrees produces a near-zero reading.",
      },
      {
        label: "Causal Verification",
        detail:
          "Testing whether changing an internal feature actually changes the output separates real causal circuits from surface correlations.",
      },
      {
        label: "Hard Release Block",
        detail:
          "Our pre-flight gate automatically blocks rollout whenever simulated signal rotation exceeds the 45-degree safety threshold.",
      },
    ],
    footerNote: "Layer 6 · 12 Python Math Labs · 48 Research Subtopics",
  },
  {
    num: "08",
    shortLabel: "08 · Receipts",
    eyebrow: "Slide 08 / 10 · Tamper-Proof Evidence Receipts",
    title: "Every calculation is signed with a *linked hash receipt*.",
    dark: true,
    lead: "Every simulation run records its exact inputs, deterministic outputs, and the fingerprint of the previous entry in a durable database. Changing even one character in an older record breaks the chain immediately.",
    visualTitle: "Linked SHA-256 receipt chain and 1-byte tamper detection",
    visualCaption:
      "An offline zero-dependency verifier checks every link in the exported JSON bundle and reports the first broken index.",
    renderVisual: Slide08Visual,
    points: [
      {
        label: "Exact Reproducibility",
        detail:
          "Running the same inputs always produces the exact same input hash and output hash, making silent number edits impossible.",
      },
      {
        label: "Single-Byte Detection",
        detail:
          "Mutating a single digit at entry #1 immediately flags first_broken_index = 1 both in the web vault and in the offline verifier.",
      },
      {
        label: "Permanent Honesty Flags",
        detail:
          "Every receipt explicitly carries hardware_validated: false and claims_allowed: false until real hardware logs and human sign-off exist.",
      },
    ],
    footerNote: "Evidence Vault · Live Chain Verification on Sheet 04",
  },
  {
    num: "09",
    shortLabel: "09 · Release Gate",
    eyebrow: "Slide 09 / 10 · Pre-Flight Release Check & Fault Testing",
    title: "Block bad rollouts *before* they reach production traffic.",
    dark: false,
    lead: "Before any architecture change ships, the pre-flight gate checks all five system invariants together and fault testing measures the impact of six failure modes—locking the rollout button if any single check fails.",
    visualTitle: "Five-check release gate scorecard and staged rollout",
    visualCaption:
      "Passing candidates advance through 0%, 5%, 25%, and 100% traffic stages with automatic rollback on any metric breach.",
    renderVisual: Slide09Visual,
    points: [
      {
        label: "Five Mandatory Checks",
        detail:
          "Serving wait limits, server network queues, 3D and robot budgets, safety detector drift, and receipt chain integrity must all pass.",
      },
      {
        label: "Six Fault Scenarios",
        detail:
          "Simulated switch pause storms, chip memory errors, router failures, 3D memory leaks, unpruned robot models, and safety evasion test recovery.",
      },
      {
        label: "Automatic Rollback",
        detail:
          "During staged rollouts, a breach in wait time or network drop rate reverts traffic immediately and logs a follow-up verification task.",
      },
    ],
    footerNote: "Pre-Flight Gate (Sheet 10) · Rollout (Sheet 08) · Fault Testing (Sheet 11)",
  },
  {
    num: "10",
    shortLabel: "10 · Verified vs. Next",
    eyebrow: "Slide 10 / 10 · Honest Boundaries & Next Steps",
    title: "What is *verified today* vs. what still needs live hardware.",
    dark: true,
    lead: "Software tests prove our math, APIs, and hash chains work reliably. They never replace measurements taken on real AI chips, real network switches, or independent human review.",
    visualTitle: "Software verification status vs. unrun live hardware gates",
    visualCaption:
      "Every unrun hardware measurement remains explicitly marked NOT_RUN until operator-owned cluster logs are ingested.",
    renderVisual: Slide10Visual,
    points: [
      {
        label: "Step 1 · Capture Live Chip Logs",
        detail:
          "Run scripts/capture_vllm_trace.py and capture_dcgm_nic.py on real server chips to compare predicted wait times against measured logs.",
      },
      {
        label: "Step 2 · Capture Switch Queues",
        detail:
          "Record real server-to-server network pause counts and tail transfer times under heavy load to calibrate Layer 3.",
      },
      {
        label: "Step 3 · Human Review Sign-Off",
        detail:
          "Complete Accept, Revise, or Reject sign-off in the Evidence Vault once measured errors stay within the 15% tolerance band.",
      },
    ],
    footerNote: "End of Briefing · Use ← / → keys or Print Deck",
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

        {/* Bespoke 2.5D Plate + Inline SVG Diagram Panel */}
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
                  ? "2.5D architectural plate of the six connected physical AI computing layers"
                  : slide.num === "08"
                    ? "2.5D architectural plate of the locked-down production deployment boundary and linked hash database"
                    : "2.5D architectural plate of the five pre-flight checks feeding staged rollout and automatic rollback"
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

        {/* 3 Mechanism Points */}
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
          SLIDE {slide.num} / 10
        </span>
      </div>
    </article>
  );
}

export default function Sheet05DeckPage() {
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
              <p className="eyebrow">Sheet 05 / 11 · Executive Architecture Deck</p>
              <h1 style={{ marginTop: 8 }}>
                <Accent text="Ten plain-English slides for *architecture reviews*." />
              </h1>
              <p className="lead">
                Zero prior hardware or machine-learning background required. Step through with
                keyboard arrows (← / →), jump to any slide below, or print all ten slides to PDF.
              </p>
            </div>
            <TitleBlock
              sheet="SHEET 05 / 11"
              title="Executive Architecture Deck"
              rev="REV 10.0"
              date="2026-12"
              status="10 SLIDES · PRINT"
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
                Print All 10 Slides
              </button>
            </div>
          </div>

          {/* Active Slide View (Screen) */}
          <div className="no-print">
            <SlideArticle slide={slide} isInteractive />
          </div>

          {/* Full 10-Slide Print Layout (Print Only) */}
          <div className="deck-print-all" style={{ display: "none" }}>
            {SLIDES.map((s) => (
              <SlideArticle key={s.num} slide={s} isInteractive={false} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
