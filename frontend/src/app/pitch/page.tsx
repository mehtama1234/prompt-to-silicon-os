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
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}>
      <svg
        viewBox="0 0 560 210"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Core AI deployment risks versus pre-flight physics verification"
      >
        <rect x="0" y="0" width="560" height="210" rx="6" fill="#2b221c" stroke="#635549" />
        <text x="16" y="24" fill="#e3b98f" fontSize="11" fontFamily="JetBrains Mono, monospace">
          WHERE AI DEPLOYMENT BUDGETS AND RELIABILITY BREAK BEFORE LAUNCH
        </text>

        <rect x="16" y="42" width="166" height="122" rx="5" fill="#3a2e26" stroke="#9b4019" strokeWidth="1.5" />
        <text x="28" y="64" fill="#e3b98f" fontSize="11" fontFamily="JetBrains Mono, monospace">
          OVERPAYING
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
          BLIND RELEASES
        </text>
        <text x="209" y="90" fill="#fbf8f2" fontSize="18" fontWeight="600" fontFamily="Source Serif 4, Georgia, serif">
          Coupled Limits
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

        <rect x="378" y="42" width="166" height="122" rx="5" fill="#3a2e26" stroke="#c98b5b" strokeWidth="1.5" />
        <text x="390" y="64" fill="#e3b98f" fontSize="11" fontFamily="JetBrains Mono, monospace">
          SAFETY DRIFT
        </text>
        <text x="390" y="90" fill="#fbf8f2" fontSize="18" fontWeight="600" fontFamily="Source Serif 4, Georgia, serif">
          Silent Shift
        </text>
        <text x="390" y="114" fill="#ece4d5" fontSize="11" fontFamily="Inter Tight, sans-serif">
          Fixed detectors go quiet
        </text>
        <text x="390" y="130" fill="#ece4d5" fontSize="11" fontFamily="Inter Tight, sans-serif">
          under training pressure.
        </text>
        <text x="390" y="152" fill="#e3b98f" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Fix: Drift rollout lock
        </text>

        <text x="16" y="192" fill="#ece4d5" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Software math and test suites verified today · Live cluster calibration remains NOT_RUN
        </text>
      </svg>
    </div>
  );
}

function Pitch02Visual() {
  const rows = [
    { layer: "Chip Memory", limit: "Word output waits on memory read speed, not math speed", color: "#9b4019" },
    { layer: "Prompt Router", limit: "Routine prompts burn flagship model capacity", color: "#5e5045" },
    { layer: "Server Switch", limit: "Full switch queues trigger link pause storms", color: "#7a5230" },
    { layer: "3D Scene RAM", limit: "Saving every camera frame crashes edge memory", color: "#5e5045" },
    { layer: "Robot Control", limit: "Training-only video helpers break 100 ms cycle limits", color: "#3a2e26" },
    { layer: "Safety Check", limit: "Training pressure rotates signals past frozen checks", color: "#9b4019" },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "713px" }}>
      <svg
        viewBox="0 0 560 228"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Coupled physical limits across AI serving, networking, robotics, and safety"
      >
        <rect x="0" y="0" width="560" height="228" rx="6" fill="#f4ede1" stroke="#dccfba" />
        <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          COUPLED PHYSICAL LIMITS MISSED BY STANDARD SERVER DASHBOARDS
        </text>
        {rows.map((r, i) => {
          const y = 38 + i * 30;
          return (
            <g key={r.layer}>
              <rect x="16" y={y} width="144" height="24" rx="4" fill={r.color} />
              <text x="26" y={y + 16} fill="#fbf8f2" fontSize="11" fontFamily="JetBrains Mono, monospace">
                {r.layer}
              </text>
              <rect x="168" y={y} width="376" height="24" rx="4" fill="#fbf8f2" stroke="#dccfba" />
              <text x="180" y={y + 16} fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
                {r.limit}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function Pitch03Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "713px" }}>
      <svg
        viewBox="0 0 560 220"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Comparison between reactive monitoring graphs and pre-flight physics checks"
      >
        <rect x="0" y="0" width="560" height="220" rx="6" fill="#f4ede1" stroke="#dccfba" />
        <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          AFTER-THE-FACT MONITORING VS. PRE-FLIGHT PHYSICS VERIFICATION
        </text>

        <rect x="16" y="40" width="254" height="164" rx="5" fill="#fbf8f2" stroke="#9b4019" strokeWidth="1.5" />
        <text x="30" y="62" fill="#9b4019" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
          STANDARD DASHBOARDS (REACTIVE)
        </text>
        <text x="30" y="88" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
          Rent server chips and ship update
        </text>
        <text x="30" y="114" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
          Users hit stalls or out-of-memory crash
        </text>
        <text x="30" y="140" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
          Read separate graphs and guess cause
        </text>
        <rect x="30" y="158" width="226" height="32" rx="4" fill="#faeee8" stroke="#9b4019" />
        <text x="143" y="178" textAnchor="middle" fill="#9b4019" fontSize="11" fontFamily="JetBrains Mono, monospace">
          Outcome: Money spent before proof
        </text>

        <rect x="290" y="40" width="254" height="164" rx="5" fill="#fbf8f2" stroke="#3a2e26" strokeWidth="1.5" />
        <text x="304" y="62" fill="#3a2e26" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
          PROMPT-TO-SILICON OS (PRE-FLIGHT)
        </text>
        <text x="304" y="88" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
          Calculate coupled layers on a laptop
        </text>
        <text x="304" y="114" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
          Block launch if any release check fails
        </text>
        <text x="304" y="140" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
          Stage traffic with automatic revert
        </text>
        <rect x="304" y="158" width="226" height="32" rx="4" fill="#ece4d5" stroke="#3a2e26" />
        <text x="417" y="178" textAnchor="middle" fill="#211a16" fontSize="11" fontFamily="JetBrains Mono, monospace">
          Outcome: Bad builds stopped early
        </text>
      </svg>
    </div>
  );
}

function Pitch04Visual() {
  const stages = [
    { key: "CALC", title: "Calculate", sub1: "Coupled physics", sub2: "Repeatable math", bg: "#3a2e26", stroke: "#3a2e26", text: "#fbf8f2", subColor: "#e3b98f" },
    { key: "GATE", title: "Gate", sub1: "Mandatory rules", sub2: "Locks bad builds", bg: "#fbf8f2", stroke: "#9b4019", text: "#211a16", subColor: "#9b4019" },
    { key: "STAGE", title: "Roll Out", sub1: "0 -> 5 -> 25 -> 100%", sub2: "Staged traffic", bg: "#fbf8f2", stroke: "#3a2e26", text: "#211a16", subColor: "#5e5045" },
    { key: "REVERT", title: "Auto-Revert", sub1: "Instant fallback", sub2: "Signed receipt", bg: "#ece4d5", stroke: "#3a2e26", text: "#211a16", subColor: "#3a2e26" },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}>
      <svg
        viewBox="0 0 560 194"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Product workflow: Calculate, Gate, Roll Out, and Auto-Revert"
      >
        <rect x="0" y="0" width="560" height="194" rx="6" fill="#f4ede1" stroke="#dccfba" />
        <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          CONNECTED RELEASE CONTROL LOOP IN ONE BROWSER WORKSPACE
        </text>
        {stages.map((s, i) => {
          const x = 16 + i * 135;
          return (
            <g key={s.key}>
              <rect x={x} y="44" width="122" height="106" rx="5" fill={s.bg} stroke={s.stroke} strokeWidth="1.5" />
              <text x={x + 12} y="66" fill={s.subColor} fontSize="10" fontFamily="JetBrains Mono, monospace">
                {s.key}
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
      </svg>
    </div>
  );
}

function Pitch05Visual() {
  const cards = [
    { val: "REPEATABLE", label: "Deterministic Math", sub: "Same inputs -> same outputs", color: "#e3b98f" },
    { val: "VERIFIED", label: "API & UI Suites", sub: "Auth, SQLite & layout pass", color: "#e3b98f" },
    { val: "1-BYTE", label: "Tamper Detection", sub: "Offline SHA-256 chain check", color: "#e3b98f" },
    { val: "NOT_RUN", label: "Live Hardware Gate", sub: "Explicitly awaits real cluster", color: "#c98b5b" },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}>
      <svg
        viewBox="0 0 560 206"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Software verification guarantees versus unrun live hardware calibration"
      >
        <rect x="0" y="0" width="560" height="206" rx="6" fill="#2b221c" stroke="#635549" />
        <text x="16" y="24" fill="#e3b98f" fontSize="11" fontFamily="JetBrains Mono, monospace">
          WHAT IS VERIFIED IN SOFTWARE TODAY VS. WHAT REQUIRES LIVE HARDWARE
        </text>
        {cards.map((c, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const x = 16 + col * 270;
          const y = 40 + row * 72;
          return (
            <g key={c.label}>
              <rect x={x} y={y} width="258" height="60" rx="5" fill="#3a2e26" stroke={c.color} strokeWidth="1.5" />
              <text x={x + 12} y={y + 24} fill={c.color} fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                {c.val}
              </text>
              <text x={x + 104} y={y + 24} fill="#fbf8f2" fontSize="12" fontWeight="600" fontFamily="Inter Tight, sans-serif">
                {c.label}
              </text>
              <text x={x + 12} y={y + 45} fill="#ece4d5" fontSize="10" fontFamily="JetBrains Mono, monospace">
                {c.sub}
              </text>
            </g>
          );
        })}
        <text x="16" y="194" fill="#ece4d5" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Offline tamper test verified: editing one character breaks the hash chain and exits 1.
        </text>
      </svg>
    </div>
  );
}

function Pitch06Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}>
      <svg
        viewBox="0 0 560 212"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Combined engineering systems creating a defensible technical advantage"
      >
        <rect x="0" y="0" width="560" height="212" rx="6" fill="#f4ede1" stroke="#dccfba" />
        <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          COUPLED PHYSICS, CRYPTOGRAPHIC INTEGRITY, AND SAFETY IN ONE ENGINE
        </text>

        <rect x="16" y="42" width="166" height="106" rx="5" fill="#fbf8f2" stroke="#3a2e26" strokeWidth="1.5" />
        <text x="28" y="64" fill="#5e5045" fontSize="10" fontFamily="JetBrains Mono, monospace">
          PHYSICS MODEL
        </text>
        <text x="28" y="86" fill="#211a16" fontSize="14" fontWeight="600" fontFamily="Source Serif 4, Georgia, serif">
          Coupled Math
        </text>
        <text x="28" y="108" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
          Chips, routing, cables,
        </text>
        <text x="28" y="126" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
          3D RAM, robot timing.
        </text>

        <rect x="197" y="42" width="166" height="106" rx="5" fill="#fbf8f2" stroke="#3a2e26" strokeWidth="1.5" />
        <text x="209" y="64" fill="#5e5045" fontSize="10" fontFamily="JetBrains Mono, monospace">
          AUDIT LEDGER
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
          SAFETY LOCK
        </text>
        <text x="390" y="86" fill="#211a16" fontSize="14" fontWeight="600" fontFamily="Source Serif 4, Georgia, serif">
          Internal Drift Gate
        </text>
        <text x="390" y="108" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
          Catches signal rotation
        </text>
        <text x="390" y="126" fill="#5e5045" fontSize="11" fontFamily="Inter Tight, sans-serif">
          and locks unsafe rollouts.
        </text>

        <rect x="16" y="162" width="528" height="34" rx="4" fill="#3a2e26" />
        <text x="280" y="183" textAnchor="middle" fill="#fbf8f2" fontSize="11" fontFamily="JetBrains Mono, monospace">
          OUTCOME: ONE UNIFIED PRE-FLIGHT VERDICT WITH TAMPER-PROOF AUDIT RECEIPT
        </text>
      </svg>
    </div>
  );
}

function Pitch07Visual() {
  const horizons = [
    { years: "2027 - 2028", title: "Serving Cost Discipline", detail1: "Small-model routing +", detail2: "split server pools", color: "#5e5045" },
    { years: "2028 - 2030", title: "3D & Robot Fleets", detail1: "Bounded 3D RAM +", detail2: "100 ms action limits", color: "#9b4019" },
    { years: "2029 - 2031", title: "Auditable Safety", detail1: "Signed release receipts +", detail2: "internal drift checks", color: "#3a2e26" },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}>
      <svg
        viewBox="0 0 560 212"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Directional industry outlook from 2027 to 2031"
      >
        <rect x="0" y="0" width="560" height="212" rx="6" fill="#f4ede1" stroke="#dccfba" />
        <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          DIRECTIONAL INDUSTRY SHIFT FROM 2027 TO 2031 (FORWARD OUTLOOK)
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
                Directional outlook
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function Pitch08Visual() {
  const buyers = [
    { name: "Cloud AI Serving", pain: "High chip bills & pause storms", win: "70%+ routing savings", color: "#5e5045" },
    { name: "Robotics & 3D Fleets", pain: "Memory crashes & missed frames", win: "Flat RAM & 100 ms fit", color: "#9b4019" },
    { name: "Safety & Audit Teams", pain: "Unverified model changes", win: "Signed SHA-256 receipts", color: "#3a2e26" },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}>
      <svg
        viewBox="0 0 560 212"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Primary enterprise buyer segments and their measurable outcomes"
      >
        <rect x="0" y="0" width="560" height="212" rx="6" fill="#f4ede1" stroke="#dccfba" />
        <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          TARGET BUYER GROUPS FACING DIRECT PHYSICAL COST OR AUDIT LOSS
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
          Target buyer profiles for upcoming design-partner pilots · Zero current paid customer claims.
        </text>
      </svg>
    </div>
  );
}

function Pitch09Visual() {
  const tiers = [
    { kind: "OPEN", name: "Free Community", price: "$0 / forever", f1: "Open Python math labs", f2: "Plain-English research", f3: "Local browser tools", border: "#dccfba", accent: "#5e5045" },
    { kind: "TEAM", name: "Team Pro", price: "Monthly / team", f1: "Shared receipt vault", f2: "Mandatory release gate", f3: "Staged rollout rules", border: "#3a2e26", accent: "#3a2e26" },
    { kind: "PRIVATE", name: "Enterprise Cloud", price: "Annual license", f1: "Private cluster deploy", f2: "Live chip calibration", f3: "Offline audit bundles", border: "#9b4019", accent: "#9b4019" },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}>
      <svg
        viewBox="0 0 560 214"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Proposed packaging ladder from Free Community to Enterprise Private Cloud"
      >
        <rect x="0" y="0" width="560" height="214" rx="6" fill="#f4ede1" stroke="#dccfba" />
        <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          PROPOSED PACKAGING LADDER: DEVELOPER ENTRY TO PRIVATE ENTERPRISE
        </text>
        {tiers.map((t, i) => {
          const x = 16 + i * 181;
          return (
            <g key={t.name}>
              <rect x={x} y="40" width="166" height="142" rx="5" fill="#fbf8f2" stroke={t.border} strokeWidth="1.5" />
              <text x={x + 12} y="62" fill={t.accent} fontSize="10" fontFamily="JetBrains Mono, monospace">
                {t.kind}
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
        <text x="16" y="202" fill="#5e5045" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Illustrative proposed packaging only · Zero current revenue or customer claims.
        </text>
      </svg>
    </div>
  );
}

function Pitch10Visual() {
  const nodes = [
    { step: "Open Labs", desc: "Python labs + research", x: 16 },
    { step: "Local Check", desc: "Browser math, zero GPU", x: 151 },
    { step: "Share Receipt", desc: "Signed JSON link in PRs", x: 286 },
    { step: "Team Upgrade", desc: "Release gates + cluster fit", x: 421 },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}>
      <svg
        viewBox="0 0 560 194"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Bottom-up developer adoption loop"
      >
        <rect x="0" y="0" width="560" height="194" rx="6" fill="#f4ede1" stroke="#dccfba" />
        <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          BOTTOM-UP DEVELOPER ADOPTION LOOP WITHOUT PROCUREMENT DELAY
        </text>
        {nodes.map((n, i) => (
          <g key={n.step}>
            <rect x={n.x} y="50" width="123" height="92" rx="5" fill="#fbf8f2" stroke={i === 3 ? "#9b4019" : "#3a2e26"} strokeWidth="1.5" />
            <text x={n.x + 10} y="78" fill={i === 3 ? "#9b4019" : "#211a16"} fontSize="12" fontWeight="600" fontFamily="Inter Tight, sans-serif">
              {n.step}
            </text>
            <text x={n.x + 10} y="104" fill="#5e5045" fontSize="10" fontFamily="Inter Tight, sans-serif">
              {n.desc}
            </text>
            {i < 3 && (
              <line x1={n.x + 123} y1="96" x2={n.x + 135} y2="96" stroke="#5e5045" strokeWidth="2" />
            )}
          </g>
        ))}
        <text x="16" y="172" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          Every shared receipt proves the math offline and brings decision-makers into the workspace.
        </text>
      </svg>
    </div>
  );
}

function Pitch11Visual() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}>
      <svg
        viewBox="0 0 560 220"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Readiness boundary comparing verified software today against 90-day live-hardware pilot gates"
      >
        <rect x="0" y="0" width="560" height="220" rx="6" fill="#f4ede1" stroke="#dccfba" />
        <text x="16" y="24" fill="#5e5045" fontSize="11" fontFamily="JetBrains Mono, monospace">
          READINESS BOUNDARY: VERIFIED SOFTWARE TODAY VS. UNRUN HARDWARE
        </text>

        <rect x="16" y="40" width="254" height="164" rx="5" fill="#fbf8f2" stroke="#3a2e26" strokeWidth="1.5" />
        <text x="30" y="62" fill="#211a16" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
          VERIFIED IN SOFTWARE TODAY
        </text>
        <text x="30" y="88" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
          • Deterministic Python physics labs
        </text>
        <text x="30" y="112" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
          • Authenticated API &amp; SQLite tests
        </text>
        <text x="30" y="136" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
          • Desktop &amp; mobile browser checks
        </text>
        <text x="30" y="160" fill="#211a16" fontSize="12" fontFamily="Inter Tight, sans-serif">
          • Offline 1-byte tamper detection
        </text>
        <text x="30" y="188" fill="#5e5045" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Repeatable math + tamper chain PASS
        </text>

        <rect x="290" y="40" width="254" height="164" rx="5" fill="#fbf8f2" stroke="#9b4019" strokeWidth="1.5" strokeDasharray="5 4" />
        <text x="304" y="62" fill="#9b4019" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
          90-DAY HARDWARE PILOTS (NOT_RUN)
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
          Live cluster capture: NOT_RUN
        </text>
        <text x="314" y="184" fill="#9b4019" fontSize="10" fontFamily="JetBrains Mono, monospace">
          Tolerance gate: within 15% error
        </text>
      </svg>
    </div>
  );
}

function Pitch12Visual() {
  const tracks = [
    { label: "PILOT", title: "Design Partner Pilot", line1: "Calibrate all layers on", line2: "one live server cluster", color: "#e3b98f" },
    { label: "AUDIT", title: "Technical Inspection", line1: "Run math labs, /decision,", line2: "and verify_receipts.py", color: "#e3b98f" },
    { label: "DEMO", title: "Investor Walkthrough", line1: "Live technical demo of", line2: "workspace + 90d plan", color: "#c98b5b" },
  ];
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "784px" }}>
      <svg
        viewBox="0 0 560 206"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Partner and investor next-step tracks"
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
          Repository: mehtama1234/prompt-to-silicon-os · Web Whitepaper: /whitepaper
        </text>
      </svg>
    </div>
  );
}

const SLIDES: PitchSlide[] = [
  {
    num: "01",
    shortLabel: "Cost & Release Risk",
    eyebrow: "Cost & Release Risk",
    title: "AI teams *overpay* for server chips and ship without checking physical limits.",
    dark: true,
    lead: "Most teams test AI updates by running them on live server clusters and watching bills climb. Prompt-to-Silicon OS calculates wait time, serving cost, memory ceilings, and safety margin across every physical layer before deployment.",
    plateSrc: "/assets/pts_investor_vision_25d.jpg",
    plateAlt: "Central verification hub connecting cloud data center racks, a robot test bench, and a locked compliance vault",
    visualTitle: "Core deployment risks addressed by pre-flight calculation",
    visualCaption: "Software math and automated tests are verified today; live cluster calibration remains explicitly unrun.",
    renderVisual: Pitch01Visual,
    points: [
      {
        label: "Routine Prompts Waste Server Budgets",
        detail: "Running simple requests on the largest AI models wastes over 70% of serving spend.",
      },
      {
        label: "Dashboards Alert Only After Outages",
        detail: "Standard server graphs only notify teams after users experience stalls or memory crashes.",
      },
      {
        label: "Pre-Flight Verification Before Rental",
        detail: "Engineers run repeatable math checks on a standard computer before renting server clusters.",
      },
    ],
    footerNote: "Prompt-to-Silicon OS · Investor & Enterprise Pitch",
  },
  {
    num: "02",
    shortLabel: "Coupled Limits",
    eyebrow: "Coupled Hardware Limits",
    title: "Speeding up the AI chip still stalls users when *memory, cables, and safety* lag behind.",
    dark: false,
    lead: "Standard server monitors track average processor load and miss how physical layers interact. Fixing one layer in isolation routinely triggers a wait-time spike, memory crash, or safety blind spot downstream.",
    plateSrc: "/assets/pts_six_layer_stack_25d.jpg",
    plateAlt: "Connected physical AI computing layers from GPU chip memory to safety verification",
    visualTitle: "Coupled physical limits from chip memory to internal safety",
    visualCaption: "Each layer enforces a hard physical boundary that breaks silently when tuned in isolation.",
    renderVisual: Pitch02Visual,
    points: [
      {
        label: "Chip Memory & Network Queues",
        detail: "Word output waits on chip memory read speed, while full switch queues trigger link pause storms.",
      },
      {
        label: "3D Scene Memory & Robot Deadlines",
        detail: "Unfiltered camera frames crash edge memory, and training-only video helpers break 100 ms robot limits.",
      },
      {
        label: "Silent Internal Safety Drift",
        detail: "Training pressure rotates internal signals nearly perpendicular to fixed linear detectors, silencing safety checks.",
      },
    ],
    footerNote: "Coupled Physical Stack · First-Principles Research",
  },
  {
    num: "03",
    shortLabel: "Pre-Flight vs. Graphs",
    eyebrow: "Observability vs. Pre-Flight",
    title: "After-the-fact graphs report outages; *pre-flight physics* stops bad builds early.",
    dark: false,
    lead: "Cloud dashboards and log viewers only report what already broke in production. They cannot predict whether a new model size, routing rule, or switch layout will violate physical limits before traffic shifts.",
    visualTitle: "Reactive outage monitoring compared against pre-flight physics verification",
    visualCaption: "Checking physical limits before launch prevents bill shocks and tail-latency outages.",
    renderVisual: Pitch03Visual,
    points: [
      {
        label: "Reactive Debugging Burns Spend",
        detail: "Teams rent costly chips, ship changes, hit wait-time spikes, and guess at root causes.",
      },
      {
        label: "Siloed Tools Miss Coupling",
        detail: "Chip profilers, switch monitors, and safety evaluators run separately with no shared math.",
      },
      {
        label: "Unified Pre-Flight Blocking",
        detail: "Our workspace evaluates every layer together and locks unsafe builds before traffic moves.",
      },
    ],
    footerNote: "Pre-Flight Verification · Blocks Unsafe Releases Early",
  },
  {
    num: "04",
    shortLabel: "Control Loop",
    eyebrow: "Unified Control Loop",
    title: "One workspace calculates limits, gates releases, stages traffic, and *auto-reverts*.",
    dark: false,
    lead: "Engineers use a single browser workspace to test hardware tradeoffs, enforce mandatory release rules, advance canary traffic, and revert automatically whenever a live limit breaks.",
    plateSrc: "/assets/pts_preflight_rollback_25d.jpg",
    plateAlt: "Pre-flight verification pillars feeding staged rollout tiers with an automatic rollback track",
    visualTitle: "Operational workflow from coupled calculation to automatic rollback",
    visualCaption: "Every calculation, release verdict, and rollback writes a linked SHA-256 receipt.",
    renderVisual: Pitch04Visual,
    points: [
      {
        label: "Calculate & Gate Together",
        detail: "Interactive sliders run repeatable Python math engines and feed a strict mandatory release gate.",
      },
      {
        label: "Measured Canary Rollout",
        detail: "Passing builds advance step by step across 0%, 5%, 25%, and 100% traffic stages.",
      },
      {
        label: "Automatic Revert & Record",
        detail: "Any wait-time or drop-rate breach reverts traffic immediately and saves an incident receipt.",
      },
    ],
    footerNote: "Interactive Browser Workspace · Ready for Local & Cluster Use",
  },
  {
    num: "05",
    shortLabel: "Software Proof",
    eyebrow: "Verified Software Baseline",
    title: "Every calculation is *deterministic*, tamper-evident, and verified offline today.",
    dark: true,
    lead: "Proven software engineering stays strictly separate from unrun live-hardware claims. Automated suites verify deterministic math, API authentication, browser workflows, and single-byte tamper detection.",
    visualTitle: "Software verification guarantees versus unrun live hardware calibration",
    visualCaption: "All automated backend, browser, math lab, and tamper-detection checks pass locally today.",
    renderVisual: Pitch05Visual,
    points: [
      {
        label: "Deterministic Physics Math",
        detail: "Identical operating inputs always yield identical wait-time, cost, memory, and safety outputs.",
      },
      {
        label: "Full-Stack Automated Checks",
        detail: "Authenticated API endpoints, SQLite persistence, and desktop and mobile layouts pass automated suites.",
      },
      {
        label: "Single-Byte Tamper Detection",
        detail: "Changing a single character in a stored receipt immediately breaks the linked SHA-256 hash chain.",
      },
    ],
    footerNote: "Verified Software Evidence · Zero Unverified Claims",
  },
  {
    num: "06",
    shortLabel: "Architecture Moat",
    eyebrow: "Defensible Architecture",
    title: "Coupled physics math, *linked hash receipts*, and safety locks reinforce one another.",
    dark: false,
    lead: "Single-layer calculators are easy to copy. Tying coupled hardware physics directly to a tamper-evident SQLite receipt ledger and an internal safety drift lock is hard to replicate.",
    plateSrc: "/assets/pts_prod_security_arch_25d.jpg",
    plateAlt: "Locked-down production deployment boundary and linked hash database",
    visualTitle: "Coupled physics, cryptographic integrity, and internal safety in one engine",
    visualCaption: "Offline zero-dependency verification checks every receipt link without trusting the server.",
    renderVisual: Pitch06Visual,
    points: [
      {
        label: "Coupled Physical Equations",
        detail: "Links chip memory, routing spend, switch queues, 3D RAM, robot timing, and safety drift together.",
      },
      {
        label: "Tamper-Evident SQLite Ledger",
        detail: "Every run records its inputs, outputs, and previous fingerprint in a durable database.",
      },
      {
        label: "Inside-the-Model Safety Lock",
        detail: "Blocks rollout whenever simulated training pressure rotates an internal safety signal away from its detector.",
      },
    ],
    footerNote: "Defensible Architecture · Physics + Hash Integrity + Safety Gate",
  },
  {
    num: "07",
    shortLabel: "2027–2031 Outlook",
    eyebrow: "Industry Outlook (2027–2031)",
    title: "Raw chip costs will fall, while *multi-layer coupling* and safety walls remain.",
    dark: false,
    lead: "Looking ahead to 2027–2031, AI teams are moving from single-chip chat services to multi-server fleets, physical robots, and mandatory safety audits. Physical limits will decide who controls costs and passes review.",
    visualTitle: "Directional industry shift across serving, robotics, and compliance",
    visualCaption: "Forward-looking directional thesis for 2027–2031, separate from verified software tests.",
    renderVisual: Pitch07Visual,
    points: [
      {
        label: "Serving Cost Discipline",
        detail: "Between 2027 and 2028, small-model routing and split server pools become baseline cost controls.",
      },
      {
        label: "Edge 3D & Robot Fleets",
        detail: "Between 2028 and 2030, spatial cameras and robot controllers enforce strict RAM caps and 100 ms timing.",
      },
      {
        label: "Auditable Safety Receipts",
        detail: "Between 2029 and 2031, regulated enterprises require tamper-proof release records before approval.",
      },
    ],
    footerNote: "Forward Industry Outlook (2027–2031) · Directional Thesis",
  },
  {
    num: "08",
    shortLabel: "Target Buyers",
    eyebrow: "Target Enterprise Buyers",
    title: "Cloud teams, robotics fleets, and auditors lose directly when *physical limits* break.",
    dark: false,
    lead: "Engineering and safety leaders who own server budgets, edge hardware reliability, and production sign-off absorb the immediate cost of unverified releases.",
    visualTitle: "Target buyer segments, core physical risk, and measurable target outcome",
    visualCaption: "Target buyer map for design-partner pilots; zero current paid customer claims.",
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
    shortLabel: "Packaging Ladder",
    eyebrow: "Proposed Packaging Ladder",
    title: "Open math labs drive adoption; teams pay for *shared release gates* and calibration.",
    dark: false,
    lead: "Under our proposed packaging model, free local calculation drives developer adoption while organizations upgrade for shared release governance, canary rollouts, and private cluster calibration.",
    visualTitle: "Proposed commercial packaging ladder from open labs to private cloud",
    visualCaption: "Illustrative packaging model only; zero current revenue or paid customer claims.",
    renderVisual: Pitch09Visual,
    points: [
      {
        label: "Free Community ($0)",
        detail: "Open access to repeatable Python math labs, plain-English research guides, and local browser calculators.",
      },
      {
        label: "Team Pro (Monthly)",
        detail: "Shared receipt ledger, mandatory release gate enforcement, and staged rollout controls.",
      },
      {
        label: "Enterprise Private Cloud",
        detail: "Isolated cluster deployment, live hardware telemetry calibration, and offline audit exports.",
      },
    ],
    footerNote: "Illustrative Proposed Packaging · Zero Current Revenue Claims",
  },
  {
    num: "10",
    shortLabel: "Adoption Loop",
    eyebrow: "Bottom-Up Adoption",
    title: "Engineers check hardware limits on a laptop and attach *signed receipts* to pull requests.",
    dark: false,
    lead: "Immediate browser utility delivers value with zero server setup. Sharing offline-verifiable JSON receipts in architecture reviews brings engineering leads and auditors into the workspace naturally.",
    visualTitle: "Bottom-up developer adoption loop driven by open labs and signed receipts",
    visualCaption: "Immediate browser utility removes procurement friction at the individual developer stage.",
    renderVisual: Pitch10Visual,
    points: [
      {
        label: "Immediate Browser Calculation",
        detail: "Test wait time, cost, and memory tradeoffs locally without renting cloud chips.",
      },
      {
        label: "Verifiable Receipt Links",
        detail: "Attach signed SHA-256 receipts and offline audit bundles to pull requests and design docs.",
      },
      {
        label: "Open Engineering Library",
        detail: "Plain-English physics labs and searchable research briefs attract builders across AI, networking, and robotics.",
      },
    ],
    footerNote: "Bottom-Up Adoption · Open Labs to Team Governance",
  },
  {
    num: "11",
    shortLabel: "Readiness Boundary",
    eyebrow: "Readiness & Hardware Boundary",
    title: "Software math is verified today; *live cluster calibration* requires partner hardware.",
    dark: false,
    lead: "Repeatable math simulations prove formula consistency and software controls. They never replace live measurements from real AI chips, real network switches, or independent human review.",
    visualTitle: "Separation between verified software suites and unrun live hardware gates",
    visualCaption: "All live cluster checks remain explicitly marked NOT_RUN until 90-day hardware pilots complete.",
    renderVisual: Pitch11Visual,
    points: [
      {
        label: "Live Chip Counters (Pilot Days 1–30)",
        detail: "NOT_RUN: Capture real AI chip timing logs on partner clusters to compare against predictions.",
      },
      {
        label: "Switch Queue Capture (Pilot Days 31–60)",
        detail: "NOT_RUN: Record live network switch queue depth and pause counts under heavy request load.",
      },
      {
        label: "Human Review Sign-Off (Pilot Days 61–90)",
        detail: "NOT_RUN: Complete Accept, Revise, or Reject sign-off once measured errors stay within 15%.",
      },
    ],
    footerNote: "Readiness Boundary · Live Cluster Calibration NOT_RUN",
  },
  {
    num: "12",
    shortLabel: "Calibration Pilot",
    eyebrow: "Calibration Pilot & Inspection",
    title: "Inspect the open workspace today or join the *90-day cluster calibration pilot*.",
    dark: true,
    lead: "Every math lab, automated test suite, release gate, and offline receipt verifier is open for direct technical inspection right now. We are recruiting design partners for live cluster calibration.",
    visualTitle: "Direct next steps for design partners, enterprise evaluators, and investors",
    visualCaption: "Full source code, repeatable physics labs, and offline receipt verifier are ready for inspection today.",
    renderVisual: Pitch12Visual,
    points: [
      {
        label: "Design Partner Pilot",
        detail: "Run our metric capture scripts on one live cluster to calibrate every physical layer against real logs.",
      },
      {
        label: "Enterprise Technical Audit",
        detail: "Inspect the /decision release gate, /chaos fault tester, and offline verify_receipts.py CLI.",
      },
      {
        label: "Investor Walkthrough",
        detail: "Schedule a live technical demo of the workspace and the 90-day hardware calibration plan.",
      },
    ],
    footerNote: "Use ← / → keys to navigate or Print / Save PDF",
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
          {slide.num} / 12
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
              <p className="eyebrow">Investor &amp; Enterprise Pitch</p>
              <h1 style={{ marginTop: 8 }}>
                <Accent text="Verify every physical AI limit *before* server spend or release." />
              </h1>
              <p className="lead">
                How coupled hardware math, tamper-evident receipts, and automatic rollback stop
                serving waste, edge crashes, and silent safety drift. Navigate with arrow keys or
                export to PDF.
              </p>
            </div>
            <TitleBlock
              sheet="INVESTOR BRIEF"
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
