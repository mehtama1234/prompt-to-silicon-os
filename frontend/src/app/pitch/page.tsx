"use client";

import { ReactNode, useEffect, useState } from "react";
import { Accent, TitleBlock } from "@/components/Chrome";

interface PitchPoint {
  label: string;
  detail: string;
}

interface PitchSlide {
  num: string;
  shortLabel: string;
  eyebrow: string;
  title: string;
  dark: boolean;
  lead: string;
  plateSrc?: string;
  plateAlt?: string;
  visualTitle: string;
  visualCaption: string;
  renderVisual: () => ReactNode;
  points: PitchPoint[];
  footerNote: string;
}

function Pitch01Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}><svg
      viewBox="0 0 560 210"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Three core AI deployment risks versus pre-flight physics verification"
    >
      <rect x="0" y="0" width="560" height="210" rx="6" fill="#2b221c" stroke="#635549" />
      <text x="16" y="24" fill="#e3b98f" fontSize="11" fontFamily="JetBrains Mono, monospace">
        WHY AI TEAMS OVERPAY AND SHIP BLIND — THREE COSTLY GAPS
      </text>

      <rect x="16" y="42" width="166" height="122" rx="5" fill="#3a2e26" stroke="#9b4019" strokeWidth="1.5" />
      <text x="28" y="64" fill="#ff9e85" fontSize="11" fontFamily="JetBrains Mono, monospace">
        1. OVERPAYING
      </text>
      <text x="28" y="90" fill="#fbf8f2" fontSize="18" fontWeight="600" fontFamily="Source Serif 4, Georgia, serif">
        70%+ Waste
      </text>
      <text x="28" y="114" fill="#ece4d5" fontSize="11" fontFamily="Inter Tight, sans-serif">
        Simple requests run on
      </text>
      <text x="28" y="130" fill="#ece4d5" fontSize="11" fontFamily="Inter Tight, sans-serif">
        large, costly AI chips.
      </text>
      <text x="28" y="152" fill="#e3b98f" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Fix: Confidence routing
      </text>

      <rect x="197" y="42" width="166" height="122" rx="5" fill="#3a2e26" stroke="#c98b5b" strokeWidth="1.5" />
      <text x="209" y="64" fill="#e3b98f" fontSize="11" fontFamily="JetBrains Mono, monospace">
        2. BLIND RELEASES
      </text>
      <text x="209" y="90" fill="#fbf8f2" fontSize="18" fontWeight="600" fontFamily="Source Serif 4, Georgia, serif">
        6 Failure Layers
      </text>
      <text x="209" y="114" fill="#ece4d5" fontSize="11" fontFamily="Inter Tight, sans-serif">
        Graphs alert only after
      </text>
      <text x="209" y="130" fill="#ece4d5" fontSize="11" fontFamily="Inter Tight, sans-serif">
        users hit stalls or crashes.
      </text>
      <text x="209" y="152" fill="#e3b98f" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Fix: Pre-flight math gate
      </text>

      <rect x="378" y="42" width="166" height="122" rx="5" fill="#3a2e26" stroke="#cdbfad" strokeWidth="1.5" />
      <text x="390" y="64" fill="#cdbfad" fontSize="11" fontFamily="JetBrains Mono, monospace">
        3. SAFETY DRIFT
      </text>
      <text x="390" y="90" fill="#fbf8f2" fontSize="18" fontWeight="600" fontFamily="Source Serif 4, Georgia, serif">
        92.4 deg Shift
      </text>
      <text x="390" y="114" fill="#ece4d5" fontSize="11" fontFamily="Inter Tight, sans-serif">
        Fixed detectors go quiet
      </text>
      <text x="390" y="130" fill="#ece4d5" fontSize="11" fontFamily="Inter Tight, sans-serif">
        under training pressure.
      </text>
      <text x="390" y="152" fill="#cdbfad" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Fix: 45 deg rollout lock
      </text>

      <text x="16" y="192" fill="#ece4d5" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Status: Software verified today · Live cluster calibration NOT_RUN (hardware_validated: false)
      </text>
    </svg></div>
  );
}

function Pitch02Visual() {
  const rows = [
    { layer: "L1 · Chip Memory", limit: "Word output waits on memory read speed", color: "#9b4019" },
    { layer: "L2 · Prompt Router", limit: "Routine prompts burn large-model spend", color: "#b66838" },
    { layer: "L3 · Server Switch", limit: "Full queues trigger link pause storms", color: "#c98b5b" },
    { layer: "L4 · 3D Scene RAM", limit: "Saving every frame crashes edge memory", color: "#7a5230" },
    { layer: "L5 · Robot Control", limit: "Video helpers break 100 ms cycle limit", color: "#5e5045" },
    { layer: "L6 · Safety Check", limit: "92.4 deg rotation silences fixed detectors", color: "#cdbfad" },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "713px" }}><svg
      viewBox="0 0 560 228"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Six physical failure points across AI serving, networking, robotics, and safety"
    >
      <rect x="0" y="0" width="560" height="228" rx="6" fill="#f4ede1" stroke="#dccfba" />
      <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        SIX PHYSICAL FAILURE POINTS MISSED BY STANDARD SERVER DASHBOARDS
      </text>
      {rows.map((r, i) => {
        const y = 38 + i * 30;
        return (
          <g key={r.layer}>
            <rect x="16" y={y} width="152" height="24" rx="4" fill={r.color} />
            <text x="26" y={y + 16} fill="#fbf8f2" fontSize="11" fontFamily="JetBrains Mono, monospace">
              {r.layer}
            </text>
            <rect x="176" y={y} width="368" height="24" rx="4" fill="#fbf8f2" stroke="#dccfba" />
            <text x="188" y={y + 16} fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
              {r.limit}
            </text>
          </g>
        );
      })}
    </svg></div>
  );
}

function Pitch03Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "713px" }}><svg
      viewBox="0 0 560 220"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Comparison between reactive monitoring graphs and pre-flight physics checks"
    >
      <rect x="0" y="0" width="560" height="220" rx="6" fill="#f4ede1" stroke="#dccfba" />
      <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        AFTER-THE-FACT MONITORING VS. PRE-FLIGHT PHYSICS VERIFICATION
      </text>

      {/* Left: Existing tools */}
      <rect x="16" y="40" width="254" height="164" rx="5" fill="#fbf8f2" stroke="#9b4019" strokeWidth="1.5" />
      <text x="30" y="62" fill="#9b4019" fontSize="12" fontWeight="600" fontFamily="JetBrains Mono, monospace">
        STANDARD DASHBOARDS (REACTIVE)
      </text>
      <text x="30" y="88" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
        1. Rent server chips and ship update
      </text>
      <text x="30" y="114" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
        2. Users hit stalls or out-of-memory crash
      </text>
      <text x="30" y="140" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
        3. Read separate graphs and guess cause
      </text>
      <rect x="30" y="158" width="226" height="32" rx="4" fill="#faeee8" stroke="#9b4019" />
      <text x="143" y="178" textAnchor="middle" fill="#9b4019" fontSize="11" fontFamily="JetBrains Mono, monospace">
        Outcome: Money spent before proof
      </text>

      {/* Right: Prompt-to-Silicon OS */}
      <rect x="290" y="40" width="254" height="164" rx="5" fill="#fbf8f2" stroke="#cdbfad" strokeWidth="1.5" />
      <text x="304" y="62" fill="#cdbfad" fontSize="12" fontWeight="600" fontFamily="JetBrains Mono, monospace">
        PROMPT-TO-SILICON OS (PRE-FLIGHT)
      </text>
      <text x="304" y="88" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
        1. Calculate all 6 layers on a laptop
      </text>
      <text x="304" y="114" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
        2. Block launch if any of 5 checks fail
      </text>
      <text x="304" y="140" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
        3. Stage traffic with automatic revert
      </text>
      <rect x="304" y="158" width="226" height="32" rx="4" fill="#ece4d5" stroke="#cdbfad" />
      <text x="417" y="178" textAnchor="middle" fill="#cdbfad" fontSize="11" fontFamily="JetBrains Mono, monospace">
        Outcome: Bad builds stopped early
      </text>
    </svg></div>
  );
}

function Pitch04Visual() {
  const steps = [
    { num: "01", title: "Calculate", sub1: "6 physical layers", sub2: "36 Python labs", bg: "#3a2e26", stroke: "#3a2e26", text: "#fbf8f2", subColor: "#e3b98f" },
    { num: "02", title: "Gate", sub1: "5 release checks", sub2: "Locks bad builds", bg: "#fbf8f2", stroke: "#9b4019", text: "#211a16", subColor: "#9b4019" },
    { num: "03", title: "Roll Out", sub1: "0 -> 5 -> 25 -> 100%", sub2: "Staged traffic", bg: "#fbf8f2", stroke: "#cdbfad", text: "#211a16", subColor: "#cdbfad" },
    { num: "04", title: "Auto-Revert", sub1: "Instant fallback", sub2: "Signed receipt", bg: "#ece4d5", stroke: "#cdbfad", text: "#211a16", subColor: "#cdbfad" },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}><svg
      viewBox="0 0 560 194"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Four-stage product workflow: Calculate, Gate, Roll Out, and Auto-Revert"
    >
      <rect x="0" y="0" width="560" height="194" rx="6" fill="#f4ede1" stroke="#dccfba" />
      <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        FOUR CONNECTED STEPS IN ONE BROWSER WORKSPACE
      </text>
      {steps.map((s, i) => {
        const x = 16 + i * 135;
        return (
          <g key={s.num}>
            <rect x={x} y="44" width="122" height="106" rx="5" fill={s.bg} stroke={s.stroke} strokeWidth="1.5" />
            <text x={x + 12} y="66" fill={s.subColor} fontSize="10" fontFamily="JetBrains Mono, monospace">
              STEP {s.num}
            </text>
            <text x={x + 12} y="90" fill={s.text} fontSize="15" fontWeight="600" fontFamily="Source Serif 4, Georgia, serif">
              {s.title}
            </text>
            <text x={x + 12} y="114" fill={s.subColor} fontSize="11" fontFamily="Inter Tight, sans-serif">
              {s.sub1}
            </text>
            <text x={x + 12} y="134" fill={s.subColor} fontSize="11" fontFamily="Inter Tight, sans-serif">
              {s.sub2}
            </text>
            {i < 3 && (
              <line x1={x + 122} y1="97" x2={x + 135} y2="97" stroke="#5e5045" strokeWidth="2" />
            )}
          </g>
        );
      })}
      <text x="16" y="176" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        Every calculation, gate verdict, and rollback writes an immutable SHA-256 hash entry.
      </text>
    </svg></div>
  );
}

function Pitch05Visual() {
  const cards = [
    { val: "36 / 36", label: "Python Math Labs", sub: "144 research topics", color: "#cdbfad" },
    { val: "30 / 30", label: "Backend API Tests", sub: "Auth + SQLite + tamper", color: "#e3b98f" },
    { val: "22 / 22", label: "Browser E2E Tests", sub: "Desktop + mobile pass", color: "#e3b98f" },
    { val: "105.8 / s", label: "Load-Test Speed", sub: "30/30 HTTP 200 · 17.5 ms", color: "#cdbfad" },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}><svg
      viewBox="0 0 560 206"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Verified software test counts and load-test latency scorecard"
    >
      <rect x="0" y="0" width="560" height="206" rx="6" fill="#2b221c" stroke="#635549" />
      <text x="16" y="24" fill="#e3b98f" fontSize="11" fontFamily="JetBrains Mono, monospace">
        VERIFIED SOFTWARE PROOF RUNNING TODAY (AUTOMATED TEST EVIDENCE)
      </text>
      {cards.map((c, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = 16 + col * 270;
        const y = 40 + row * 72;
        return (
          <g key={c.label}>
            <rect x={x} y={y} width="258" height="60" rx="5" fill="#3a2e26" stroke={c.color} strokeWidth="1.5" />
            <text x={x + 14} y={y + 26} fill="#fbf8f2" fontSize="18" fontWeight="600" fontFamily="Source Serif 4, Georgia, serif">
              {c.val}
            </text>
            <text x={x + 114} y={y + 24} fill={c.color} fontSize="12" fontWeight="600" fontFamily="Inter Tight, sans-serif">
              {c.label}
            </text>
            <text x={x + 114} y={y + 44} fill="#ece4d5" fontSize="10" fontFamily="JetBrains Mono, monospace">
              {c.sub}
            </text>
          </g>
        );
      })}
      <text x="16" y="194" fill="#cdbfad" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Offline tamper test verified: 1-byte edit flags first_broken_index = 1 and exits 1.
      </text>
    </svg></div>
  );
}

function Pitch06Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}><svg
      viewBox="0 0 560 212"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Three combined engineering layers creating a defensible technical advantage"
    >
      <rect x="0" y="0" width="560" height="212" rx="6" fill="#f4ede1" stroke="#dccfba" />
      <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        THREE COUPLED SYSTEMS WORKING AS ONE RELEASE ENGINE
      </text>

      <rect x="16" y="42" width="166" height="106" rx="5" fill="#fbf8f2" stroke="#3a2e26" strokeWidth="1.5" />
      <text x="28" y="64" fill="#9b4019" fontSize="10" fontFamily="JetBrains Mono, monospace">
        PART A · PHYSICS
      </text>
      <text x="28" y="86" fill="#211a16" fontSize="14" fontWeight="600" fontFamily="Source Serif 4, Georgia, serif">
        6-Layer Math
      </text>
      <text x="28" y="108" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
        Chips, routing, cables,
      </text>
      <text x="28" y="126" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
        3D RAM, robot timing.
      </text>

      <rect x="197" y="42" width="166" height="106" rx="5" fill="#fbf8f2" stroke="#cdbfad" strokeWidth="1.5" />
      <text x="209" y="64" fill="#cdbfad" fontSize="10" fontFamily="JetBrains Mono, monospace">
        PART B · INTEGRITY
      </text>
      <text x="209" y="86" fill="#211a16" fontSize="14" fontWeight="600" fontFamily="Source Serif 4, Georgia, serif">
        Linked Hash Chain
      </text>
      <text x="209" y="108" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
        Durable SQLite ledger +
      </text>
      <text x="209" y="126" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
        offline SHA-256 verifier.
      </text>

      <rect x="378" y="42" width="166" height="106" rx="5" fill="#fbf8f2" stroke="#9b4019" strokeWidth="1.5" />
      <text x="390" y="64" fill="#9b4019" fontSize="10" fontFamily="JetBrains Mono, monospace">
        PART C · SAFETY
      </text>
      <text x="390" y="86" fill="#211a16" fontSize="14" fontWeight="600" fontFamily="Source Serif 4, Georgia, serif">
        Internal Drift Gate
      </text>
      <text x="390" y="108" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
        Detects 92.4 deg rotation
      </text>
      <text x="390" y="126" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
        and locks rollout at 45 deg.
      </text>

      <rect x="16" y="162" width="528" height="34" rx="4" fill="#3a2e26" />
      <text x="280" y="183" textAnchor="middle" fill="#fbf8f2" fontSize="11" fontFamily="JetBrains Mono, monospace">
        RESULT: ONE UNIFIED PRE-FLIGHT VERDICT WITH TAMPER-PROOF AUDIT RECEIPT
      </text>
    </svg></div>
  );
}

function Pitch07Visual() {
  const horizons = [
    { years: "2027 - 2028", title: "Serving Cost Discipline", detail1: "Small-model routing +", detail2: "split server pools", color: "#cdbfad" },
    { years: "2028 - 2030", title: "3D & Robot Fleets", detail1: "Bounded 3D RAM +", detail2: "100 ms action limits", color: "#9b4019" },
    { years: "2029 - 2031", title: "Mandatory Safety Audits", detail1: "Signed release receipts +", detail2: "internal drift checks", color: "#3a2e26" },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}><svg
      viewBox="0 0 560 212"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Three to five year industry outlook from 2027 to 2031"
    >
      <rect x="0" y="0" width="560" height="212" rx="6" fill="#f4ede1" stroke="#dccfba" />
      <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        [3-5 YEAR OUTLOOK] DIRECTIONAL SHIFT FROM 2027 TO 2031
      </text>
      <line x1="36" y1="62" x2="524" y2="62" stroke="#dccfba" strokeWidth="3" />
      {horizons.map((h, i) => {
        const x = 16 + i * 181;
        return (
          <g key={h.years}>
            <circle cx={x + 83} cy="62" r="7" fill={h.color} />
            <text x={x + 83} y="46" textAnchor="middle" fill={h.color} fontSize="11" fontFamily="JetBrains Mono, monospace">
              {h.years}
            </text>
            <rect x={x} y="80" width="166" height="106" rx="5" fill="#fbf8f2" stroke={h.color} strokeWidth="1.5" />
            <text x={x + 12} y="106" fill="#211a16" fontSize="13" fontWeight="600" fontFamily="Inter Tight, sans-serif">
              {h.title}
            </text>
            <text x={x + 12} y="132" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
              {h.detail1}
            </text>
            <text x={x + 12} y="150" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
              {h.detail2}
            </text>
            <text x={x + 12} y="174" fill={h.color} fontSize="10" fontFamily="JetBrains Mono, monospace">
              [3-5 Year Outlook]
            </text>
          </g>
        );
      })}
    </svg></div>
  );
}

function Pitch08Visual() {
  const buyers = [
    { name: "Cloud AI Serving", pain: "High chip bills & pause storms", win: "70%+ routing savings", color: "#cdbfad" },
    { name: "Robotics & 3D Fleets", pain: "Memory crashes & missed frames", win: "Flat RAM & 100 ms fit", color: "#9b4019" },
    { name: "Safety & Audit Teams", pain: "Unverified model changes", win: "Signed SHA-256 receipts", color: "#3a2e26" },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}><svg
      viewBox="0 0 560 212"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Three primary enterprise buyer segments and their measurable outcomes"
    >
      <rect x="0" y="0" width="560" height="212" rx="6" fill="#f4ede1" stroke="#dccfba" />
      <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        THREE TARGET BUYER GROUPS WITH DIRECT PHYSICAL LOSS RISK
      </text>
      {buyers.map((b, i) => {
        const y = 42 + i * 52;
        return (
          <g key={b.name}>
            <rect x="16" y={y} width="528" height="42" rx="5" fill="#fbf8f2" stroke={b.color} strokeWidth="1.5" />
            <rect x="16" y={y} width="160" height="42" rx="5" fill={b.color} />
            <text x="28" y={y + 25} fill="#fbf8f2" fontSize="12" fontWeight="600" fontFamily="Inter Tight, sans-serif">
              {b.name}
            </text>
            <text x="188" y={y + 25} fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
              Risk: {b.pain}
            </text>
            <text x="386" y={y + 25} fill={b.color} fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
              {b.win}
            </text>
          </g>
        );
      })}
      <text x="16" y="202" fill="#5e5045" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Zero current paid customer claims — target buyer profiles for upcoming 90-day pilot program.
      </text>
    </svg></div>
  );
}

function Pitch09Visual() {
  const tiers = [
    { name: "Free Community", price: "$0 / forever", f1: "36 open Python labs", f2: "144 research topics", f3: "Local browser tools", border: "#dccfba", accent: "#5e5045" },
    { name: "Team Pro", price: "Monthly / team", f1: "Shared receipt vault", f2: "5-check release gate", f3: "Staged rollout rules", border: "#cdbfad", accent: "#cdbfad" },
    { name: "Enterprise Cloud", price: "Annual license", f1: "Private cluster deploy", f2: "Live chip calibration", f3: "Offline audit bundles", border: "#9b4019", accent: "#9b4019" },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}><svg
      viewBox="0 0 560 214"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Illustrative three-tier pricing ladder from Free Community to Enterprise Private Cloud"
    >
      <rect x="0" y="0" width="560" height="214" rx="6" fill="#f4ede1" stroke="#dccfba" />
      <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        [ILLUSTRATIVE PRICING TIER] OPEN DEVELOPER ENTRY TO PRIVATE ENTERPRISE
      </text>
      {tiers.map((t, i) => {
        const x = 16 + i * 181;
        return (
          <g key={t.name}>
            <rect x={x} y="40" width="166" height="142" rx="5" fill="#fbf8f2" stroke={t.border} strokeWidth="1.5" />
            <text x={x + 12} y="62" fill={t.accent} fontSize="10" fontFamily="JetBrains Mono, monospace">
              TIER 0{i + 1}
            </text>
            <text x={x + 12} y="84" fill="#211a16" fontSize="14" fontWeight="600" fontFamily="Source Serif 4, Georgia, serif">
              {t.name}
            </text>
            <text x={x + 12} y="106" fill={t.accent} fontSize="12" fontWeight="600" fontFamily="JetBrains Mono, monospace">
              {t.price}
            </text>
            <line x1={x + 12} y1="116" x2={x + 154} y2="116" stroke="#dccfba" />
            <text x={x + 12} y="134" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
              • {t.f1}
            </text>
            <text x={x + 12} y="152" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
              • {t.f2}
            </text>
            <text x={x + 12} y="170" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
              • {t.f3}
            </text>
          </g>
        );
      })}
      <text x="16" y="202" fill="#9b4019" fontSize="10" fontFamily="JetBrains Mono, monospace">
        [Illustrative Pricing Tier] Proposed packaging only — zero current revenue or customer claims.
      </text>
    </svg></div>
  );
}

function Pitch10Visual() {
  const nodes = [
    { step: "1. Open Labs", desc: "36 Python labs + 144 topics", x: 16 },
    { step: "2. 10-Sec Sandbox", desc: "Instant browser math run", x: 151 },
    { step: "3. Share Receipt", desc: "Signed JSON link in PRs", x: 286 },
    { step: "4. Team Upgrade", desc: "Release gates + cluster fit", x: 421 },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}><svg
      viewBox="0 0 560 194"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Four-step bottom-up developer adoption loop"
    >
      <rect x="0" y="0" width="560" height="194" rx="6" fill="#f4ede1" stroke="#dccfba" />
      <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        BOTTOM-UP DEVELOPER ADOPTION LOOP (ZERO SALES FRICTION)
      </text>
      {nodes.map((n, i) => (
        <g key={n.step}>
          <rect x={n.x} y="50" width="123" height="92" rx="5" fill="#fbf8f2" stroke={i === 3 ? "#cdbfad" : "#3a2e26"} strokeWidth="1.5" />
          <text x={n.x + 10} y="78" fill={i === 3 ? "#cdbfad" : "#9b4019"} fontSize="12" fontWeight="600" fontFamily="Inter Tight, sans-serif">
            {n.step}
          </text>
          <text x={n.x + 10} y="104" fill="#5e5045" fontSize="10" fontFamily="Inter Tight, sans-serif">
            {n.desc}
          </text>
          {i < 3 && (
            <line x1={n.x + 123} y1="96" x2={n.x + 135} y2="96" stroke="#9b4019" strokeWidth="2" />
          )}
        </g>
      ))}
      <text x="16" y="172" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        Every shared receipt proves the math offline and brings decision-makers into the workspace.
      </text>
    </svg></div>
  );
}

function Pitch11Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}><svg
      viewBox="0 0 560 220"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Honest readiness boundary comparing verified software today against 90-day live-hardware pilot gates"
    >
      <rect x="0" y="0" width="560" height="220" rx="6" fill="#f4ede1" stroke="#dccfba" />
      <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
        HONEST READINESS BOUNDARY: VERIFIED SOFTWARE VS. NOT_RUN HARDWARE
      </text>

      {/* Left: Verified Today */}
      <rect x="16" y="40" width="254" height="164" rx="5" fill="#fbf8f2" stroke="#cdbfad" strokeWidth="1.5" />
      <text x="30" y="62" fill="#cdbfad" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
        VERIFIED IN SOFTWARE TODAY
      </text>
      <text x="30" y="88" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
        • 6 physical layers · 36/36 Python labs
      </text>
      <text x="30" y="112" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
        • 144 plain-English research topics
      </text>
      <text x="30" y="136" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
        • 30/30 backend + 22/22 browser tests
      </text>
      <text x="30" y="160" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
        • 30/30 load-test 200s (105.8 req/s)
      </text>
      <text x="30" y="188" fill="#cdbfad" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Repeatable math + tamper chain PASS
      </text>

      {/* Right: Next 90 Days NOT_RUN */}
      <rect x="290" y="40" width="254" height="164" rx="5" fill="#fbf8f2" stroke="#9b4019" strokeWidth="1.5" strokeDasharray="5 4" />
      <text x="304" y="62" fill="#9b4019" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
        NEXT 90-DAY PILOTS (NOT_RUN)
      </text>
      <text x="304" y="88" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
        • Days 1-30: Live AI chip counters
      </text>
      <text x="304" y="112" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
        • Days 31-60: Switch queue captures
      </text>
      <text x="304" y="136" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
        • Days 61-90: Human review sign-off
      </text>
      <rect x="304" y="152" width="226" height="40" rx="4" fill="#faeee8" stroke="#9b4019" />
      <text x="314" y="168" fill="#9b4019" fontSize="10" fontFamily="JetBrains Mono, monospace">
        hardware_validated: false
      </text>
      <text x="314" y="184" fill="#9b4019" fontSize="10" fontFamily="JetBrains Mono, monospace">
        claims_allowed: false
      </text>
    </svg></div>
  );
}

function Pitch12Visual() {
  const tracks = [
    { label: "TRACK 01", title: "Design Partner Pilot", line1: "Calibrate 6 layers on", line2: "one live server cluster", color: "#cdbfad" },
    { label: "TRACK 02", title: "Technical Inspection", line1: "Run 36 labs, /decision,", line2: "and verify_receipts.py", color: "#e3b98f" },
    { label: "TRACK 03", title: "Investor Walkthrough", line1: "15-min live demo of", line2: "11-sheet OS + 90d plan", color: "#c98b5b" },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}><svg
      viewBox="0 0 560 206"
      style={{ width: "100%", height: "auto", display: "block" }}
      role="img"
      aria-label="Three partner and investor next-step tracks"
    >
      <rect x="0" y="0" width="560" height="206" rx="6" fill="#2b221c" stroke="#635549" />
      <text x="16" y="24" fill="#e3b98f" fontSize="11" fontFamily="JetBrains Mono, monospace">
        PARTNER &amp; INVESTOR NEXT STEPS — OPEN FOR DIRECT VERIFICATION
      </text>
      {tracks.map((t, i) => {
        const x = 16 + i * 181;
        return (
          <g key={t.label}>
            <rect x={x} y="42" width="166" height="114" rx="5" fill="#3a2e26" stroke={t.color} strokeWidth="1.5" />
            <text x={x + 12} y="64" fill={t.color} fontSize="10" fontFamily="JetBrains Mono, monospace">
              {t.label}
            </text>
            <text x={x + 12} y="88" fill="#fbf8f2" fontSize="14" fontWeight="600" fontFamily="Source Serif 4, Georgia, serif">
              {t.title}
            </text>
            <text x={x + 12} y="114" fill="#ece4d5" fontSize="11" fontFamily="Inter Tight, sans-serif">
              {t.line1}
            </text>
            <text x={x + 12} y="132" fill="#ece4d5" fontSize="11" fontFamily="Inter Tight, sans-serif">
              {t.line2}
            </text>
          </g>
        );
      })}
      <text x="16" y="186" fill="#ece4d5" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Repo: mehtama1234/prompt-to-silicon-os · review_status: draft_awaiting_meaning_review
      </text>
    </svg></div>
  );
}

const SLIDES: PitchSlide[] = [
  {
    num: "01",
    shortLabel: "01 · Hero",
    eyebrow: "Slide 01 / 12 · Prompt-to-Silicon OS",
    title: "Why AI teams *overpay* and ship blind.",
    dark: true,
    lead: "Most teams test AI updates by running them on live server clusters and watching bills climb. Every request crosses six physical layers before a user sees an answer. Prompt-to-Silicon OS calculates wait time, cost, and safety margin across all six layers before deployment.",
    plateSrc: "/assets/pts_investor_vision_25d.jpg",
    plateAlt: "2.5D plate of a central verification hub connecting cloud data center racks, a robot test bench, and a locked compliance vault",
    visualTitle: "Three costly deployment gaps solved by pre-flight math",
    visualCaption: "Verified software suite today; live cluster calibration stays explicitly marked NOT_RUN.",
    renderVisual: Pitch01Visual,
    points: [
      {
        label: "Overpaying on Hardware",
        detail: "Running simple requests on the largest AI models wastes over 70% of serving spend.",
      },
      {
        label: "Blind Releases",
        detail: "Standard server graphs only alert teams after users hit slowdowns or crashes.",
      },
      {
        label: "Pre-Flight Proof",
        detail: "Engineers run repeatable math checks on a regular computer before renting server clusters.",
      },
    ],
    footerNote: "Prompt-to-Silicon OS · Investor & Enterprise Pitch Deck",
  },
  {
    num: "02",
    shortLabel: "02 · Problem",
    eyebrow: "Slide 02 / 12 · The Problem",
    title: "Six *physical failure points* that standard dashboards miss.",
    dark: false,
    lead: "Standard server tools track average processor load and miss how physical layers interact. Fixing one layer often triggers a slowdown, memory crash, or safety blind spot in another layer.",
    plateSrc: "/assets/pts_six_layer_stack_25d.jpg",
    plateAlt: "2.5D architectural plate of the six connected physical AI computing layers",
    visualTitle: "Six coupled physical limits from chip memory to internal safety",
    visualCaption: "Each layer has a hard physical limit that breaks silently if checked in isolation.",
    renderVisual: Pitch02Visual,
    points: [
      {
        label: "Chips & Network Links",
        detail: "Word output waits on chip memory read speed, while full switch queues trigger pause storms.",
      },
      {
        label: "3D Scenes & Robot Timing",
        detail: "Unfiltered camera frames crash edge memory, and extra video helpers break 100 ms robot limits.",
      },
      {
        label: "Silent Safety Drift",
        detail: "Training pressure can rotate internal signals by 92.4 degrees, silencing fixed safety detectors.",
      },
    ],
    footerNote: "6 Coupled Physical Layers · 144 Research Subtopics",
  },
  {
    num: "03",
    shortLabel: "03 · Status Quo",
    eyebrow: "Slide 03 / 12 · Why Existing Tools Fail",
    title: "After-the-fact graphs vs. *pre-flight physics checks*.",
    dark: false,
    lead: "Cloud dashboards and log viewers only report what already broke in production. They cannot predict whether a new model or server layout will break physical limits before traffic shifts.",
    visualTitle: "Reactive outage monitoring compared against pre-flight physics verification",
    visualCaption: "Checking physical limits before deployment stops costly outages and bill shocks early.",
    renderVisual: Pitch03Visual,
    points: [
      {
        label: "Reactive Monitoring",
        detail: "Teams rent costly chips, ship changes, hit wait-time spikes, and then guess at fixes.",
      },
      {
        label: "Siloed Tools",
        detail: "Chip profilers, switch monitors, and safety evaluators run separately with no shared math.",
      },
      {
        label: "Unified Release Check",
        detail: "Our workspace evaluates all six layers together and blocks unsafe builds before launch.",
      },
    ],
    footerNote: "Pre-Flight Verification · Stops Bad Builds Before Traffic Moves",
  },
  {
    num: "04",
    shortLabel: "04 · Product",
    eyebrow: "Slide 04 / 12 · The Product",
    title: "Calculate, gate, roll out, and *auto-revert* in one workspace.",
    dark: false,
    lead: "Engineers use one browser workspace to test hardware tradeoffs, verify five mandatory release rules, advance staged traffic, and revert automatically on any breach.",
    plateSrc: "/assets/pts_preflight_rollback_25d.jpg",
    plateAlt: "2.5D architectural plate of the five pre-flight checks feeding staged rollout and automatic rollback",
    visualTitle: "Four-stage operational workflow from math lab to automatic rollback",
    visualCaption: "All four stages run through one unified backend and write signed SHA-256 receipts.",
    renderVisual: Pitch04Visual,
    points: [
      {
        label: "Calculate & Gate",
        detail: "Interactive sliders run 36 Python math labs and feed a strict 5-check release gate.",
      },
      {
        label: "Staged Rollout",
        detail: "Passing candidates advance step by step across 0%, 5%, 25%, and 100% traffic stages.",
      },
      {
        label: "Auto-Revert & Audit",
        detail: "Any wait-time or drop-rate breach reverts traffic immediately and logs an incident receipt.",
      },
    ],
    footerNote: "11 Interactive Workspace Sheets · Ready for Local & Cluster Use",
  },
  {
    num: "05",
    shortLabel: "05 · Proof",
    eyebrow: "Slide 05 / 12 · Live Software Proof Today",
    title: "Verified *tests, speed, and tamper-proof receipts* today.",
    dark: true,
    lead: "We separate proven software engineering from unrun live-hardware claims. Every metric below comes directly from repeatable automated tests running in this repository right now.",
    visualTitle: "Automated test suite counts, load-test speed, and tamper detection",
    visualCaption: "Measured 105.8 requests/sec with 17.5 ms median response time and 30/30 HTTP 200 responses.",
    renderVisual: Pitch05Visual,
    points: [
      {
        label: "36 Labs & 144 Topics",
        detail: "Every physical layer is backed by passing Python math labs and plain-English references.",
      },
      {
        label: "52 Automated E2E Tests",
        detail: "30/30 backend API tests and 22/22 desktop and mobile browser tests pass cleanly.",
      },
      {
        label: "1-Byte Tamper Detection",
        detail: "Changing a single digit in a stored receipt immediately breaks the SHA-256 hash chain.",
      },
    ],
    footerNote: "Verified Software Totals · Zero Unverified Claims",
  },
  {
    num: "06",
    shortLabel: "06 · Moat",
    eyebrow: "Slide 06 / 12 · Technical Moat",
    title: "Coupled 6-layer physics + *linked hash chain* + internal safety.",
    dark: false,
    lead: "Single-layer calculators are easy to copy. Connecting coupled physical hardware math directly to a tamper-proof SQLite receipt ledger and an internal safety rotation lock is hard to replicate.",
    plateSrc: "/assets/pts_prod_security_arch_25d.jpg",
    plateAlt: "2.5D architectural plate of the locked-down production deployment boundary and linked hash database",
    visualTitle: "Three coupled systems forming a single verifiable release engine",
    visualCaption: "Offline zero-dependency verification checks every receipt link without trusting the server.",
    renderVisual: Pitch06Visual,
    points: [
      {
        label: "Coupled 6-Layer Math",
        detail: "Links chip memory, routing, switch queues, 3D RAM, robot timing, and safety drift together.",
      },
      {
        label: "Linked SHA-256 Ledger",
        detail: "Every run records its inputs, outputs, and previous fingerprint in a durable SQLite database.",
      },
      {
        label: "Inside-the-Model Safety",
        detail: "Blocks rollout whenever simulated training pressure rotates an internal safety signal past 45 degrees.",
      },
    ],
    footerNote: "Defensible Architecture · Math + Hash Integrity + Safety Gate",
  },
  {
    num: "07",
    shortLabel: "07 · 3-5 Years",
    eyebrow: "Slide 07 / 12 · Next 3–5 Years (2027–2031)",
    title: "Where AI serving, *world models, and safety* are headed.",
    dark: false,
    lead: "[3–5 Year Outlook] AI teams are moving from single-chip chat apps to multi-server fleets, live 3D robots, and mandatory safety audits. Physical limits will decide who controls costs and passes review.",
    visualTitle: "Directional 2027 to 2031 shift across serving, robotics, and compliance",
    visualCaption: "Tagged [3–5 Year Outlook]: directional industry thesis, not a guaranteed market forecast.",
    renderVisual: Pitch07Visual,
    points: [
      {
        label: "2027–2028 · Serving Cost",
        detail: "[3–5 Year Outlook] Small-model routing and split server pools become standard to control AI serving bills.",
      },
      {
        label: "2028–2030 · Robot Fleets",
        detail: "[3–5 Year Outlook] Live 3D cameras and robot controllers enforce strict RAM caps and 100 ms timing.",
      },
      {
        label: "2029–2031 · Safety Audits",
        detail: "[3–5 Year Outlook] Regulated buyers require tamper-proof release receipts before approving updates.",
      },
    ],
    footerNote: "[3–5 Year Outlook] · Directional Industry View (2027–2031)",
  },
  {
    num: "08",
    shortLabel: "08 · Buyers",
    eyebrow: "Slide 08 / 12 · Commercial Opportunities & Target Buyers",
    title: "Three buyer groups with *direct physical loss risk*.",
    dark: false,
    lead: "Cloud AI teams, robotics fleet operators, and enterprise safety auditors lose real money or fail compliance whenever AI deployments miss physical hardware limits.",
    visualTitle: "Target buyer segments, core physical risk, and measurable target outcome",
    visualCaption: "Target buyer map for upcoming design-partner pilots; zero current paid customer claims.",
    renderVisual: Pitch08Visual,
    points: [
      {
        label: "Cloud AI Serving Teams",
        detail: "Cut per-request chip spend with confidence routing and prevent switch pause storms.",
      },
      {
        label: "Robotics & Spatial Fleets",
        detail: "Keep 3D scene memory flat on edge chips and meet 10-actions-per-second deadlines.",
      },
      {
        label: "Safety & Audit Leaders",
        detail: "Require linked SHA-256 release receipts and internal drift checks before production approval.",
      },
    ],
    footerNote: "Target Buyers · Cloud AI · Robotics Fleets · Enterprise Safety",
  },
  {
    num: "09",
    shortLabel: "09 · Pricing",
    eyebrow: "Slide 09 / 12 · Business Model & Pricing Tiers",
    title: "Free community labs to *enterprise private cloud*.",
    dark: false,
    lead: "[Illustrative Pricing Tier] Open individual math labs drive fast developer adoption. Teams upgrade for shared release gates, staged rollouts, and private cluster calibration.",
    visualTitle: "Proposed three-tier commercial packaging ladder",
    visualCaption: "Tagged [Illustrative Pricing Tier]: proposed model with zero current revenue or customer claims.",
    renderVisual: Pitch09Visual,
    points: [
      {
        label: "Free Community ($0)",
        detail: "[Illustrative Pricing Tier] Full access to 36 Python math labs, 144 topics, and local calculators.",
      },
      {
        label: "Team Pro (Monthly)",
        detail: "[Illustrative Pricing Tier] Shared receipt ledger, 5-check release gate, and staged rollout controls.",
      },
      {
        label: "Enterprise Private Cloud",
        detail: "[Illustrative Pricing Tier] Isolated cluster deployment, live hardware calibration, and audit exports.",
      },
    ],
    footerNote: "[Illustrative Pricing Tier] · Zero Current Revenue Claims",
  },
  {
    num: "10",
    shortLabel: "10 · Growth",
    eyebrow: "Slide 10 / 12 · Community & Bottom-Up Growth",
    title: "10-second sandbox, *shareable receipts*, and open labs.",
    dark: false,
    lead: "Engineers get value in ten seconds with zero server setup. Sharing signed JSON receipts in architecture reviews pulls engineering leads and auditors into the workspace naturally.",
    visualTitle: "Four-step bottom-up adoption loop driven by open labs and signed receipts",
    visualCaption: "Immediate browser utility removes long procurement delays at the individual developer stage.",
    renderVisual: Pitch10Visual,
    points: [
      {
        label: "10-Second Browser Sandbox",
        detail: "Test wait time, cost, and memory tradeoffs immediately without renting cloud chips.",
      },
      {
        label: "Shareable Receipt Links",
        detail: "Attach verifiable SHA-256 receipts and offline audit bundles to pull requests and design docs.",
      },
      {
        label: "Open 36-Lab Library",
        detail: "Plain-English math labs and 144 research topics attract builders across AI, networking, and robotics.",
      },
    ],
    footerNote: "Bottom-Up Growth · Open Labs -> Sandbox -> Team Upgrade",
  },
  {
    num: "11",
    shortLabel: "11 · Honesty",
    eyebrow: "Slide 11 / 12 · Honest Readiness Boundary",
    title: "Verified software today vs. *90-day live-hardware pilots*.",
    dark: false,
    lead: "Repeatable math simulations prove software behavior and cause-and-effect tradeoffs. They never replace live measurements from real AI chips, real network switches, or human review.",
    visualTitle: "Strict separation between verified software tests and NOT_RUN live hardware",
    visualCaption: "All outputs retain hardware_validated: false and claims_allowed: false until 90-day pilots complete.",
    renderVisual: Pitch11Visual,
    points: [
      {
        label: "Days 1–30 · Chip Counters",
        detail: "NOT_RUN: Capture live AI chip timing logs on partner clusters to compare against predictions.",
      },
      {
        label: "Days 31–60 · Switch Queues",
        detail: "NOT_RUN: Record live network switch queue depth and pause counts under heavy request load.",
      },
      {
        label: "Days 61–90 · Human Review",
        detail: "NOT_RUN: Complete Accept, Revise, or Reject sign-off once measured errors stay within 15%.",
      },
    ],
    footerNote: "hardware_validated: false · claims_allowed: false · NOT_RUN",
  },
  {
    num: "12",
    shortLabel: "12 · Next Steps",
    eyebrow: "Slide 12 / 12 · Partner & Investor Next Steps",
    title: "Join the *90-day calibration pilot* or inspect the code today.",
    dark: true,
    lead: "Every math lab, automated test suite, release gate, and offline receipt verifier is open for direct technical inspection right now. We are seeking design partners for live cluster calibration.",
    visualTitle: "Three direct next-step tracks for design partners, evaluators, and investors",
    visualCaption: "Full source code, 36 math labs, and offline receipt verifier are ready for inspection today.",
    renderVisual: Pitch12Visual,
    points: [
      {
        label: "Design Partner Pilot",
        detail: "Run our metric capture scripts on one live cluster to calibrate all six layers against real logs.",
      },
      {
        label: "Enterprise Technical Audit",
        detail: "Inspect the /decision release gate, /chaos fault tester, and offline verify_receipts.py CLI.",
      },
      {
        label: "Investor Walkthrough",
        detail: "Schedule a 15-minute live demo of the 11-sheet workspace and the 90-day hardware roadmap.",
      },
    ],
    footerNote: "End of Pitch Deck · Use ← / → keys or Print / Save PDF",
  },
];

function PitchSlideArticle({
  slide,
  isInteractive,
}: {
  slide: PitchSlide;
  isInteractive: boolean;
}) {
  return (
    <article
      className={`deck-card ${slide.dark ? "dark-slide" : ""}`}
      data-testid={isInteractive ? "pitch-active-slide" : undefined}
    >
      <div>
        <p className="eyebrow">{slide.eyebrow}</p>
        <h2 style={{ marginTop: 10, maxWidth: "28ch" }}>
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
          {slide.plateSrc && (
            <img
              src={slide.plateSrc}
              alt={slide.plateAlt ?? slide.visualTitle}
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
          SLIDE {slide.num} / 12
        </span>
      </div>
    </article>
  );
}

export default function PitchDeckPage() {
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
              <p className="eyebrow">Investor &amp; Enterprise Pitch Deck · 12 Slides</p>
              <h1 style={{ marginTop: 8 }}>
                <Accent text="Twelve plain-English slides for *investors and enterprise buyers*." />
              </h1>
              <p className="lead">
                Zero prior hardware, finance, or AI background required. Step through with
                keyboard arrows (← / →), jump to any slide below, or export all twelve slides to PDF.
              </p>
            </div>
            <TitleBlock
              sheet="PITCH DECK"
              title="Investor & Enterprise Deck"
              rev="REV 12.0"
              date="2026-12"
              status="12 SLIDES · PRINT PDF"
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
            <div className="seg" role="tablist" aria-label="Pitch slide selector">
              {SLIDES.map((s, i) => (
                <button
                  key={s.num}
                  type="button"
                  role="tab"
                  aria-pressed={i === idx}
                  aria-selected={i === idx}
                  data-testid={`pitch-slide-btn-${s.num}`}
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
            <PitchSlideArticle slide={slide} isInteractive />
          </div>

          <div className="deck-print-all" style={{ display: "none" }}>
            {SLIDES.map((s) => (
              <PitchSlideArticle key={s.num} slide={s} isInteractive={false} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
