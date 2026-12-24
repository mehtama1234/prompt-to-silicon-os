"use client";

import Link from "next/link";
import { TitleBlock } from "@/components/Chrome";

const SECTIONS = [
  { id: "start-here", num: "01", label: "Start Here" },
  { id: "six-layers", num: "02", label: "6-Layer Solution" },
  { id: "architecture", num: "03", label: "Production Architecture" },
  { id: "workflow", num: "04", label: "Operator Control Loop" },
  { id: "horizon-outlook", num: "05", label: "2027–2031 Outlook" },
  { id: "evidence-boundary", num: "06", label: "Evidence Boundary" },
] as const;

const LAYERS = [
  {
    num: "Layer 01",
    title: "Large Language Model Serving",
    limit: "waiting_or_movement",
    happens:
      "Reading a prompt uses chip math heavily. Writing each output word re-reads billions of stored numbers from chip main memory.",
    breaks:
      "Mixing prompt reading and word writing on one chip stalls output. Oversized memory blocks waste chip space.",
    solution:
      "Split prompt-reading and word-writing server pools. Store conversation memory in fixed 16-word pages and tile math on-chip.",
    disproof:
      "Raise chip memory read speed on real hardware. If word wait time does not drop proportionally, math or software overhead is the true limit.",
  },
  {
    num: "Layer 02",
    title: "Small Model Routing",
    limit: "incentive_or_proxy_gap",
    happens:
      "A fast confidence check sends routine requests to a compact compressed model and hard requests to a large model.",
    breaks:
      "Sending every prompt to a large model wastes money. Sending hard prompts to a small model causes wrong answers.",
    solution:
      "Combine confidence-checked routing, draft-and-verify decoding, and 4-bit weight compression to cut serving cost by over 70%.",
    disproof:
      "Grade routed answers against human ground truth. If small-model errors exceed the quality cap on confident prompts, the threshold is wrong.",
  },
  {
    num: "Layer 03",
    title: "Server-to-Server Network Links",
    limit: "feedback_or_delay",
    happens:
      "Split serving pools copy saved conversation memory over high-speed cables instead of recomputing prompts locally.",
    breaks:
      "Full switch queues trigger pause signals across ports. A pause storm stalls other servers and beats local recomputation speed.",
    solution:
      "Compare cable memory copy time against local recomputation. Mark queues early before buffers fill and verify route origins.",
    disproof:
      "Measure real switch queue depths and tail transfer times. If cable copy stays slower with shallow queues, software serialization dominates.",
  },
  {
    num: "Layer 04",
    title: "Live 3D Scene Updates",
    limit: "boundary_constraint",
    happens:
      "A live camera stream updates stored 3D room points on an edge chip as new video frames arrive.",
    breaks:
      "Adding new 3D points on every frame fills edge chip memory until an out-of-memory crash halts the device.",
    solution:
      "Check frame render error every frame. Update only pixels above the error limit and prune redundant points under the memory ceiling.",
    disproof:
      "Replay a continuous camera stream on edge hardware. If memory still grows without bound, pruning does not offset scene growth.",
  },
  {
    num: "Layer 05",
    title: "Robot & Vehicle Video Control",
    limit: "waiting_or_movement",
    happens:
      "Robot models learn physics by predicting future video frames during training alongside steering or arm actions.",
    breaks:
      "Leaving the extra video-prediction branch active during live operation breaks strict 100 millisecond (10 actions per second) deadlines.",
    solution:
      "Prune training-only video experts before deployment so only the fast action branch runs inside the 100 millisecond budget.",
    disproof:
      "Measure camera-to-action time on the deployed robot chip. If frame time still exceeds 100 milliseconds after pruning, camera encoding dominates.",
  },
  {
    num: "Layer 06",
    title: "Inside-the-Model Safety Checks",
    limit: "information",
    happens:
      "Linear detectors inspect internal model numbers to flag unsafe concepts before output reaches users.",
    breaks:
      "After 150 steps of optimization pressure, internal signals can rotate 92.44 degrees. Frozen detectors drop near zero while unsafe outputs continue.",
    solution:
      "Track feature separation, causal feature localization, and detector rotation angle. Block release whenever safety drift crosses the threshold.",
    disproof:
      "Run adversarial fine-tuning against a frozen detector on a live model. If recall stays high while unsafe output persists, rotation did not occur.",
  },
] as const;

const EVIDENCE_ROWS = [
  {
    area: "Backend API, auth, SQLite WAL restarts & 1-byte tamper test",
    status: "VERIFIED",
    ok: true,
    detail: "30/30 backend pytest tests passing",
  },
  {
    area: "Desktop (1440x900) & mobile (390x844) browser interface",
    status: "VERIFIED",
    ok: true,
    detail: "22/22 Playwright end-to-end tests passing",
  },
  {
    area: "6-layer repeatable zero-hardware math simulations",
    status: "VERIFIED",
    ok: true,
    detail: "36/36 Python math labs passing across 144 subtopics",
  },
  {
    area: "Concurrent backend HTTP load check",
    status: "VERIFIED",
    ok: true,
    detail: "30/30 HTTP 200 at 105.8 requests/sec, 17.5 ms median (p50)",
  },
  {
    area: "Offline cryptographic receipt chain verification",
    status: "VERIFIED",
    ok: true,
    detail: "scripts/verify_receipts.py exits 0 intact, 1 on 1-byte edit",
  },
  {
    area: "Live AI chip serving counters (capture_vllm_trace.py)",
    status: "NOT_RUN",
    ok: false,
    detail: "hardware_validated: false — requires operator cluster capture",
  },
  {
    area: "Live chip memory & network switch capture (capture_dcgm_nic.py)",
    status: "NOT_RUN",
    ok: false,
    detail: "hardware_validated: false — requires operator switch capture",
  },
  {
    area: "Live robot & 3D video hardware replay (replay_wam_stream.py)",
    status: "NOT_RUN",
    ok: false,
    detail: "hardware_validated: false — requires edge hardware replay",
  },
  {
    area: "Independent Human Meaning Review (Accept / Revise / Reject)",
    status: "NOT_RUN",
    ok: false,
    detail: "claims_allowed: false — awaits reviewer sign-off in /evidence",
  },
] as const;

function SixLayerFlowSvg() {
  const nodes = [
    { x: 16, y: 54, w: 120, title: "1. Request", sub: "Text or camera", accent: "var(--espresso)" },
    { x: 156, y: 54, w: 132, title: "2. Small Router", sub: "Over 70% cost cut", accent: "var(--rust)" },
    { x: 308, y: 54, w: 136, title: "3. Chip Memory", sub: "16-word pages", accent: "var(--rust)" },
    { x: 464, y: 54, w: 136, title: "4. Server Links", sub: "Queue & pause guard", accent: "var(--mute)" },
    { x: 620, y: 54, w: 140, title: "5. 3D & Robot", sub: "100 ms frame cap", accent: "var(--mute)" },
    { x: 780, y: 54, w: 140, title: "6. Safety Check", sub: "92.4 deg drift guard", accent: "var(--err)" },
    { x: 940, y: 54, w: 124, title: "Release Gate", sub: "GO or BLOCK", accent: "var(--ink)" },
  ];

  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "1512px" }}><svg
      viewBox="0 0 1080 190"
      role="img"
      aria-label="End-to-end 6-layer solution flow diagram from request to release verdict"
      style={{ width: "100%", height: "auto", display: "block" }}
      data-testid="whitepaper-flow-svg"
    >
      <rect x="1" y="1" width="1078" height="188" rx="6" fill="var(--card)" stroke="var(--line)" strokeWidth="1.5" />
      <text x="20" y="28" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="500">
        FIG 01 · END-TO-END 6-LAYER SOLUTION FLOW (REQUEST TO RELEASE VERDICT)
      </text>

      {nodes.map((n, idx) => (
        <g key={n.title}>
          <rect x={n.x} y={n.y} width={n.w} height="76" rx="5" fill="var(--card)" stroke={n.accent} strokeWidth="1.6" />
          <rect x={n.x} y={n.y} width={n.w} height="6" rx="2" fill={n.accent} />
          <text
            x={n.x + n.w / 2}
            y={n.y + 34}
            textAnchor="middle"
            fill="var(--ink)"
            fontFamily="Inter Tight, sans-serif"
            fontSize="13"
            fontWeight="500"
          >
            {n.title}
          </text>
          <text
            x={n.x + n.w / 2}
            y={n.y + 56}
            textAnchor="middle"
            fill="var(--mute)"
            fontFamily="JetBrains Mono, monospace"
            fontSize="10"
          >
            {n.sub}
          </text>
          {idx < nodes.length - 1 && (
            <g>
              <line
                x1={n.x + n.w + 2}
                y1={n.y + 38}
                x2={nodes[idx + 1].x - 6}
                y2={n.y + 38}
                stroke="var(--espresso)"
                strokeWidth="1.5"
              />
              <polygon
                points={`${nodes[idx + 1].x - 2},${n.y + 38} ${nodes[idx + 1].x - 9},${n.y + 33} ${nodes[idx + 1].x - 9},${n.y + 43}`}
                fill="var(--espresso)"
              />
            </g>
          )}
        </g>
      ))}

      <rect x="16" y="148" width="1048" height="26" rx="4" fill="var(--espresso)" />
      <text x="540" y="165" textAnchor="middle" fill="var(--peach)" fontFamily="JetBrains Mono, monospace" fontSize="11">
        EVERY STEP WRITES INPUTS + OUTPUTS TO A LINKED SHA-256 RECEIPT BEFORE RELEASE GATING
      </text>
    </svg></div>
  );
}

function ProductionArchitectureSvg() {
  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "1680px" }}><svg
      viewBox="0 0 1080 270"
      role="img"
      aria-label="Production deployment and security architecture diagram"
      style={{ width: "100%", height: "auto", display: "block" }}
      data-testid="whitepaper-arch-svg"
    >
      <rect x="1" y="1" width="1078" height="268" rx="6" fill="var(--card)" stroke="var(--line)" strokeWidth="1.5" />
      <text x="20" y="28" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="500">
        FIG 02 · PRODUCTION DEPLOYMENT &amp; SECURITY BOUNDARY (DOCKER COMPOSE + KUBERNETES)
      </text>

      {/* Public Zone */}
      <rect x="18" y="46" width="180" height="196" rx="5" fill="var(--card)" stroke="var(--line)" strokeWidth="1.5" />
      <text x="108" y="68" textAnchor="middle" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="10">
        PUBLIC BROWSER
      </text>
      <rect x="34" y="88" width="148" height="72" rx="4" fill="var(--card)" stroke="var(--espresso)" strokeWidth="1.5" />
      <text x="108" y="116" textAnchor="middle" fill="var(--ink)" fontFamily="Inter Tight, sans-serif" fontSize="13" fontWeight="500">
        Operator Browser
      </text>
      <text x="108" y="138" textAnchor="middle" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="10">
        HTTPS :3000 only
      </text>
      <text x="108" y="218" textAnchor="middle" fill="var(--rust)" fontFamily="JetBrains Mono, monospace" fontSize="10">
        Backend never exposed
      </text>

      {/* Arrow 1 */}
      <line x1="198" y1="124" x2="236" y2="124" stroke="var(--espresso)" strokeWidth="1.8" />
      <polygon points="242,124 233,119 233,129" fill="var(--espresso)" />

      {/* Private Network Box */}
      <rect x="246" y="46" width="816" height="196" rx="6" fill="var(--sand)" stroke="var(--espresso)" strokeDasharray="5 4" strokeWidth="1.5" />
      <text x="262" y="68" fill="var(--espresso)" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="500">
        PRIVATE INTERNAL CONTAINER NETWORK (NON-ROOT LINUX USERS)
      </text>

      {/* Frontend Container */}
      <rect x="264" y="84" width="210" height="138" rx="5" fill="var(--card)" stroke="var(--rust)" strokeWidth="1.6" />
      <text x="369" y="108" textAnchor="middle" fill="var(--rust)" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="500">
        NON-ROOT FRONTEND
      </text>
      <text x="369" y="130" textAnchor="middle" fill="var(--ink)" fontFamily="Inter Tight, sans-serif" fontSize="14" fontWeight="500">
        Next.js Runtime Proxy
      </text>
      <text x="369" y="152" textAnchor="middle" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="10">
        /api/v1/[...path]
      </text>
      <text x="369" y="174" textAnchor="middle" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="10">
        Forwards to PTS_BACKEND_URL
      </text>
      <text x="369" y="196" textAnchor="middle" fill="var(--ink)" fontFamily="JetBrains Mono, monospace" fontSize="10">
        HTTP Security Headers
      </text>

      {/* Arrow 2 */}
      <line x1="474" y1="150" x2="514" y2="150" stroke="var(--espresso)" strokeWidth="1.8" />
      <polygon points="520,150 511,145 511,155" fill="var(--espresso)" />

      {/* Backend Container */}
      <rect x="524" y="84" width="244" height="138" rx="5" fill="var(--card)" stroke="var(--espresso)" strokeWidth="1.6" />
      <text x="646" y="108" textAnchor="middle" fill="var(--espresso)" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="500">
        NON-ROOT BACKEND (:8100)
      </text>
      <text x="646" y="130" textAnchor="middle" fill="var(--ink)" fontFamily="Inter Tight, sans-serif" fontSize="14" fontWeight="500">
        FastAPI + 6-Layer Engines
      </text>
      <text x="646" y="152" textAnchor="middle" fill="var(--rust)" fontFamily="JetBrains Mono, monospace" fontSize="10">
        PTS_AUTH_MODE=token (401/200)
      </text>
      <text x="646" y="174" textAnchor="middle" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="10">
        workspace_id + X-Request-ID
      </text>
      <text x="646" y="196" textAnchor="middle" fill="var(--ink)" fontFamily="JetBrains Mono, monospace" fontSize="10">
        /health/live · /health/ready
      </text>

      {/* Arrow 3a & 3b */}
      <line x1="768" y1="122" x2="812" y2="122" stroke="var(--espresso)" strokeWidth="1.8" />
      <polygon points="818,122 809,117 809,127" fill="var(--espresso)" />

      <line x1="768" y1="186" x2="812" y2="186" stroke="var(--espresso)" strokeWidth="1.8" />
      <polygon points="818,186 809,181 809,191" fill="var(--espresso)" />

      {/* Storage Box */}
      <rect x="822" y="84" width="224" height="66" rx="5" fill="var(--espresso)" stroke="var(--espresso)" strokeWidth="1.5" />
      <text x="934" y="108" textAnchor="middle" fill="var(--peach)" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="500">
        SQLITE WAL LEDGER
      </text>
      <text x="934" y="128" textAnchor="middle" fill="var(--card)" fontFamily="JetBrains Mono, monospace" fontSize="10">
        Linked SHA-256 Hash Chain
      </text>
      <text x="934" y="143" textAnchor="middle" fill="var(--sand)" fontFamily="JetBrains Mono, monospace" fontSize="9">
        1-byte edit fails verification
      </text>

      {/* Metrics Box */}
      <rect x="822" y="160" width="224" height="62" rx="5" fill="var(--card)" stroke="var(--ink)" strokeWidth="1.6" />
      <text x="934" y="184" textAnchor="middle" fill="var(--ink)" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="500">
        PROMETHEUS /metrics
      </text>
      <text x="934" y="204" textAnchor="middle" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="10">
        105.8 RPS · 17.5 ms p50
      </text>
    </svg></div>
  );
}

function RollbackControlLoopSvg() {
  const stages = [
    { x: 248, label: "0% Shadow", sub: "Mirror only" },
    { x: 432, label: "5% Canary", sub: "Watch limits" },
    { x: 616, label: "25% Region", sub: "Check queues" },
    { x: 800, label: "100% Fleet", sub: "Full rollout" },
  ];

  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "1680px" }}><svg
      viewBox="0 0 1080 240"
      role="img"
      aria-label="Pre-flight 5-check gate and 4-stage canary rollout with automatic rollback loop"
      style={{ width: "100%", height: "auto", display: "block" }}
      data-testid="whitepaper-rollout-svg"
    >
      <rect x="1" y="1" width="1078" height="238" rx="6" fill="var(--card)" stroke="var(--line)" strokeWidth="1.5" />
      <text x="20" y="28" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="500">
        FIG 03 · 5-CHECK PRE-FLIGHT GATE &amp; AUTOMATIC ROLLBACK CONTROL LOOP
      </text>

      {/* Gate Box */}
      <rect x="20" y="54" width="194" height="92" rx="5" fill="var(--espresso)" stroke="var(--espresso)" strokeWidth="1.5" />
      <text x="117" y="78" textAnchor="middle" fill="var(--peach)" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="500">
        5-CHECK PRE-FLIGHT
      </text>
      <text x="117" y="100" textAnchor="middle" fill="var(--card)" fontFamily="Inter Tight, sans-serif" fontSize="13">
        Wait · Network · 3D/Robot
      </text>
      <text x="117" y="119" textAnchor="middle" fill="var(--card)" fontFamily="Inter Tight, sans-serif" fontSize="13">
        Safety Drift · Hash Chain
      </text>
      <text x="117" y="137" textAnchor="middle" fill="var(--peach)" fontFamily="JetBrains Mono, monospace" fontSize="9">
        Any failure locks launch
      </text>

      {/* Arrow into Stage 1 */}
      <line x1="214" y1="92" x2="242" y2="92" stroke="var(--ink)" strokeWidth="2" />
      <polygon points="248,92 239,87 239,97" fill="var(--ink)" />

      {/* 4 Rollout Stages */}
      {stages.map((st, idx) => (
        <g key={st.label}>
          <rect x={st.x} y="62" width="150" height="62" rx="5" fill="var(--sand)" stroke="var(--ink)" strokeWidth="1.6" />
          <text
            x={st.x + 75}
            y="88"
            textAnchor="middle"
            fill="var(--ink)"
            fontFamily="Inter Tight, sans-serif"
            fontSize="14"
            fontWeight="500"
          >
            {st.label}
          </text>
          <text
            x={st.x + 75}
            y="109"
            textAnchor="middle"
            fill="var(--ink)"
            fontFamily="JetBrains Mono, monospace"
            fontSize="10"
          >
            {st.sub}
          </text>
          {idx < stages.length - 1 && (
            <g>
              <line x1={st.x + 150} y1="92" x2={stages[idx + 1].x - 6} y2="92" stroke="var(--ink)" strokeWidth="1.8" />
              <polygon
                points={`${stages[idx + 1].x},${92} ${stages[idx + 1].x - 8},${87} ${stages[idx + 1].x - 8},${97}`}
                fill="var(--ink)"
              />
            </g>
          )}
        </g>
      ))}

      {/* Calibration Box */}
      <rect x="970" y="54" width="92" height="92" rx="5" fill="var(--card)" stroke="var(--rust)" strokeWidth="1.5" />
      <text x="1016" y="88" textAnchor="middle" fill="var(--rust)" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="500">
        CALIBRATE
      </text>
      <text x="1016" y="108" textAnchor="middle" fill="var(--ink)" fontFamily="Inter Tight, sans-serif" fontSize="11">
        15% drift
      </text>
      <text x="1016" y="124" textAnchor="middle" fill="var(--ink)" fontFamily="Inter Tight, sans-serif" fontSize="11">
        band check
      </text>
      <line x1="950" y1="92" x2="964" y2="92" stroke="var(--rust)" strokeWidth="1.8" />
      <polygon points="970,92 962,87 962,97" fill="var(--rust)" />

      {/* Auto-Rollback Path */}
      <path
        d="M 691 124 L 691 190 L 323 190 L 323 130"
        fill="none"
        stroke="var(--err)"
        strokeWidth="2"
        strokeDasharray="6 4"
      />
      <polygon points="323,124 318,133 328,133" fill="var(--err)" />
      <rect x="380" y="172" width="260" height="34" rx="4" fill="var(--err-wash)" stroke="var(--err)" strokeWidth="1.4" />
      <text x="510" y="193" textAnchor="middle" fill="var(--err)" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="500">
        LIMIT BREACH -&gt; AUTO-ROLLBACK + REPORT
      </text>

      <text x="20" y="220" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="10">
        Every promotion, breach, and revert writes a signed SHA-256 entry and Markdown/JSON report.
      </text>
    </svg></div>
  );
}

function EvidenceBoundarySvg() {
  const bars = [
    { label: "Backend pytest suite", text: "30 / 30 PASS", pct: 100, verified: true },
    { label: "Playwright browser E2E", text: "22 / 22 PASS", pct: 100, verified: true },
    { label: "Python math labs", text: "36 / 36 PASS", pct: 100, verified: true },
    { label: "HTTP load test (105.8 RPS)", text: "30 / 30 HTTP 200", pct: 100, verified: true },
    { label: "Live AI chip counters", text: "NOT_RUN (hardware_validated: false)", pct: 0, verified: false },
    { label: "Live switch packet capture", text: "NOT_RUN (hardware_validated: false)", pct: 0, verified: false },
    { label: "Live robot hardware replay", text: "NOT_RUN (hardware_validated: false)", pct: 0, verified: false },
    { label: "Human Meaning Review", text: "NOT_RUN (claims_allowed: false)", pct: 0, verified: false },
  ];

  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "1375px" }}><svg
      viewBox="0 0 1080 310"
      role="img"
      aria-label="Verified software checks versus unrun live hardware and human review gates"
      style={{ width: "100%", height: "auto", display: "block" }}
      data-testid="whitepaper-evidence-svg"
    >
      <rect x="1" y="1" width="1078" height="308" rx="6" fill="var(--card)" stroke="var(--line)" strokeWidth="1.5" />
      <text x="20" y="28" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="500">
        FIG 05 · VERIFIED SOFTWARE CHECKS VS. UNRUN LIVE HARDWARE &amp; HUMAN GATES
      </text>

      {bars.map((b, i) => {
        const y = 50 + i * 30;
        const barW = 460;
        return (
          <g key={b.label}>
            <text x="22" y={y + 15} fill="var(--ink)" fontFamily="Inter Tight, sans-serif" fontSize="13">
              {b.label}
            </text>
            <rect
              x="265"
              y={y + 2}
              width={barW}
              height="18"
              rx="3"
              fill={b.verified ? "var(--sand)" : "var(--card)"}
              stroke={b.verified ? "var(--ink)" : "var(--mute)"}
              strokeDasharray={b.verified ? undefined : "4 3"}
              strokeWidth="1.2"
            />
            {b.pct > 0 && (
              <rect x="265" y={y + 2} width={barW} height="18" rx="3" fill="var(--ink)" />
            )}
            <text
              x="742"
              y={y + 15}
              fill={b.verified ? "var(--ink)" : "var(--rust)"}
              fontFamily="JetBrains Mono, monospace"
              fontSize="11"
              fontWeight="500"
            >
              {b.text}
            </text>
          </g>
        );
      })}
    </svg></div>
  );
}

function HorizonOutlookSvg() {
  const milestones = [
    {
      x: 20,
      headerBg: "var(--espresso)",
      headerFg: "var(--peach)",
      border: "var(--espresso)",
      era: "2026 · TODAY",
      lines: [
        "Split prompt & write pools",
        "4-bit weights & 16-word pages",
        "Manual release gates per team",
      ],
      foot: "High multi-layer tuning cost",
    },
    {
      x: 380,
      headerBg: "var(--rust)",
      headerFg: "var(--card)",
      border: "var(--rust)",
      era: "2028 · NEAR TERM",
      lines: [
        "Faster stacked chip memory",
        "Optical links across racks",
        "Coupled pre-flight release gates",
      ],
      foot: "Lower raw cost per word",
    },
    {
      x: 740,
      headerBg: "var(--ink)",
      headerFg: "var(--card)",
      border: "var(--ink)",
      era: "2031 · MATURE",
      lines: [
        "Low-precision weights default",
        "Automated canary auto-revert",
        "Signed receipt compliance audits",
      ],
      foot: "Spend shifts to safety & control",
    },
  ];

  const opps = [
    {
      x: 20,
      accent: "var(--rust)",
      title: "1. Coupled Serving Gate",
      buyer: "Buyer: Cloud AI platform teams",
      impact: "Cuts >70% spend & tail wait",
      model: "Per-cluster software license",
    },
    {
      x: 284,
      accent: "var(--rust)",
      title: "2. Switch Queue Verifier",
      buyer: "Buyer: Data-center net ops",
      impact: "Blocks rack pause storms",
      model: "Per-cluster software license",
    },
    {
      x: 548,
      accent: "var(--espresso)",
      title: "3. Edge 3D & Robot Audit",
      buyer: "Buyer: Robotics & vehicle teams",
      impact: "Enforces 100 ms & memory caps",
      model: "Pre-flight compliance audit",
    },
    {
      x: 812,
      accent: "var(--ink)",
      title: "4. Safety Receipt Ledger",
      buyer: "Buyer: Regulated enterprises",
      impact: "Catches drift + proves config",
      model: "Managed verification service",
    },
  ];

  return (
    <div className="chart-frame" tabIndex={0} role="region" aria-label="Chart (scrolls sideways on a small screen)" style={{ ["--fw" as string]: "1512px" }}><svg
      viewBox="0 0 1080 420"
      role="img"
      aria-label="2026 to 2028 to 2031 Horizon and Commercial Opportunity Map for Prompt-to-Silicon OS"
      style={{ width: "100%", height: "auto", display: "block" }}
      data-testid="whitepaper-horizon-svg"
    >
      <rect x="1" y="1" width="1078" height="418" rx="6" fill="var(--card)" stroke="var(--line)" strokeWidth="1.5" />
      <text x="20" y="28" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="500">
        FIG 04 · [3-5 YEAR OUTLOOK] 2026 -&gt; 2028 -&gt; 2031 HORIZON &amp; COMMERCIAL OPPORTUNITY MAP
      </text>

      {milestones.map((m, idx) => (
        <g key={m.era}>
          <rect x={m.x} y="46" width="320" height="126" rx="5" fill="var(--card)" stroke={m.border} strokeWidth="1.5" />
          <rect x={m.x} y="46" width="320" height="28" rx="4" fill={m.headerBg} />
          <text x={m.x + 160} y="64" textAnchor="middle" fill={m.headerFg} fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="600">
            {m.era}
          </text>
          <text x={m.x + 16} y="95" fill="var(--ink)" fontFamily="Inter Tight, sans-serif" fontSize="12.5">
            • {m.lines[0]}
          </text>
          <text x={m.x + 16} y="116" fill="var(--ink)" fontFamily="Inter Tight, sans-serif" fontSize="12.5">
            • {m.lines[1]}
          </text>
          <text x={m.x + 16} y="137" fill="var(--ink)" fontFamily="Inter Tight, sans-serif" fontSize="12.5">
            • {m.lines[2]}
          </text>
          <text x={m.x + 16} y="160" fill="var(--mute)" fontFamily="JetBrains Mono, monospace" fontSize="10">
            {m.foot}
          </text>
          {idx < milestones.length - 1 && (
            <g>
              <line x1={m.x + 320} y1="109" x2={milestones[idx + 1].x - 8} y2="109" stroke="var(--espresso)" strokeWidth="2" />
              <polygon
                points={`${milestones[idx + 1].x - 2},109 ${milestones[idx + 1].x - 11},103 ${milestones[idx + 1].x - 11},115`}
                fill="var(--espresso)"
              />
            </g>
          )}
        </g>
      ))}

      {/* Hard Physical & Math Walls Strip */}
      <rect x="20" y="190" width="1040" height="54" rx="5" fill="var(--card)" stroke="var(--rust)" strokeWidth="1.5" />
      <rect x="20" y="190" width="8" height="54" rx="2" fill="var(--rust)" />
      <text x="42" y="211" fill="var(--rust)" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="600">
        PHYSICAL &amp; MATHEMATICAL WALLS THAT REMAIN THROUGH 2031
      </text>
      <text x="42" y="232" fill="var(--ink)" fontFamily="Inter Tight, sans-serif" fontSize="12.5">
        Multi-layer coupling · Switch queue buildup · 100 ms robot timing wall · Frozen-monitor rotation evasion
      </text>

      {/* Commercial Opportunity Cards */}
      {opps.map((o) => (
        <g key={o.title}>
          <rect x={o.x} y="262" width="248" height="136" rx="5" fill="var(--card)" stroke={o.accent} strokeWidth="1.5" />
          <rect x={o.x} y="262" width="248" height="6" rx="2" fill={o.accent} />
          <text x={o.x + 14} y="290" fill="var(--ink)" fontFamily="Inter Tight, sans-serif" fontSize="13" fontWeight="600">
            {o.title}
          </text>
          <text x={o.x + 14} y="314" fill="var(--mute)" fontFamily="Inter Tight, sans-serif" fontSize="11.5">
            {o.buyer}
          </text>
          <text x={o.x + 14} y="336" fill="var(--ink)" fontFamily="Inter Tight, sans-serif" fontSize="11.5">
            {o.impact}
          </text>
          <rect x={o.x + 14} y="354" width="220" height="28" rx="4" fill="var(--espresso)" />
          <text x={o.x + 124} y="372" textAnchor="middle" fill="var(--peach)" fontFamily="JetBrains Mono, monospace" fontSize="10">
            {o.model}
          </text>
        </g>
      ))}
    </svg></div>
  );
}

export default function WhitepaperPage() {
  return (
    <>
      {/* Hero Band */}
      <section className="band dk">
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
            <div style={{ maxWidth: 740 }}>
              <p className="eyebrow">Sheet 12 · Production Platform &amp; Solution Whitepaper</p>
              <h1 style={{ marginTop: 10 }}>
                Prompt-to-Silicon OS: <em>Six Physical Layers</em>, One Verified Gate
              </h1>
              <p className="lead">
                A plain-English technical guide for leaders and engineers. No prior AI, chip,
                networking, or container background is required.
              </p>
              <div className="no-print" style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="cta"
                  onClick={() => window.print()}
                  data-testid="whitepaper-print-btn"
                >
                  Print / Save as PDF
                </button>
                <Link className="cta ghost" href="/decision" prefetch={false}>
                  Open Pre-Flight Gate
                </Link>
                <Link className="cta ghost" href="/evidence" prefetch={false}>
                  Inspect 36 Labs &amp; Ledger
                </Link>
              </div>
            </div>

            <TitleBlock
              sheet="SHEET 12 / 12"
              title="Platform Whitepaper"
              rev="REV 1.0"
              date="2026-12"
              status="DRAFT · UNRUN HW"
              dark
            />
          </div>

          {/* KPI Strip */}
          <div className="grid g4" style={{ marginTop: 28 }}>
            <div className="kpi-card">
              <p className="eyebrow">Automated Tests</p>
              <p className="kpi-val num">30/30 · 22/22</p>
              <p className="kpi-sub">Backend pytest &amp; Playwright desktop/mobile E2E</p>
            </div>
            <div className="kpi-card">
              <p className="eyebrow">Research &amp; Math Labs</p>
              <p className="kpi-val num">36/36 · 144</p>
              <p className="kpi-sub">Deterministic Python labs &amp; indexed subtopics</p>
            </div>
            <div className="kpi-card">
              <p className="eyebrow">Verified HTTP Load</p>
              <p className="kpi-val num">105.8 RPS</p>
              <p className="kpi-sub">30/30 HTTP 200 · 17.5 ms median (p50) wait</p>
            </div>
            <div className="kpi-card">
              <p className="eyebrow">Live Cluster Gate</p>
              <p className="kpi-val num" style={{ color: "var(--peach)" }}>
                NOT_RUN
              </p>
              <p className="kpi-sub">hardware_validated: false · claims_allowed: false</p>
            </div>
          </div>

          {/* Section Jump Bar */}
          <nav
            aria-label="Whitepaper sections"
            className="no-print"
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              marginTop: 24,
              paddingTop: 18,
              borderTop: "1px solid var(--line-strong)",
            }}
          >
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="mono"
                style={{
                  fontSize: 14,
                  padding: "6px 10px",
                  minHeight: 44,
                  display: "inline-flex",
                  alignItems: "center",
                  border: "1px solid var(--line-strong)",
                  borderRadius: 4,
                  textDecoration: "none",
                }}
              >
                {s.num} · {s.label}
              </a>
            ))}
          </nav>
        </div>
      </section>

      {/* Section 1: Start Here */}
      <section id="start-here" className="band">
        <div className="wrap">
          <p className="eyebrow">Section 01 · Start Here</p>
          <h2 style={{ marginTop: 8 }}>What This Platform Does in Four Plain Steps</h2>
          <p className="lead">
            Every text prompt or robot camera frame crosses six physical layers. A delay, memory
            crash, or safety error in any layer can break the whole service.
          </p>

          <div className="grid g4" style={{ marginTop: 24 }}>
            <article className="card">
              <span className="badge rust">STEP 01</span>
              <h3>Enter Operating Numbers</h3>
              <p>
                Set request rate, prompt length, saved-memory reuse, cable speed, chip memory cap,
                and response wait limits.
              </p>
            </article>
            <article className="card">
              <span className="badge rust">STEP 02</span>
              <h3>Calculate All Six Layers</h3>
              <p>
                Six repeatable Python math engines compute wait times, serving cost, memory usage,
                bottlenecks, and safety drift together.
              </p>
            </article>
            <article className="card">
              <span className="badge ok">STEP 03</span>
              <h3>Stamp Linked Receipts</h3>
              <p>
                Every run writes to a durable database with a linked SHA-256 fingerprint. Changing
                one byte breaks verification immediately.
              </p>
            </article>
            <article className="card">
              <span className="badge ok">STEP 04</span>
              <h3>Gate &amp; Auto-Revert</h3>
              <p>
                A 5-check release gate blocks unsafe changes. Passing updates advance from 0% to
                100% traffic with automatic rollback.
              </p>
            </article>
          </div>

          <div className="sheet" style={{ marginTop: 28 }}>
            <SixLayerFlowSvg />
            <div className="figfoot">
              <p className="cap">
                All six physical layers share one calculation pipeline so serving, networking,
                robotics, and safety teams test tradeoffs together before deployment.
              </p>
              <span className="badge">Zero-GPU Math Simulation</span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: 6-Layer Solution */}
      <section id="six-layers" className="band band-sand">
        <div className="wrap">
          <p className="eyebrow">Section 02 · Deep First Principles</p>
          <h2 style={{ marginTop: 8 }}>The Six-Layer Physical Solution</h2>
          <p className="lead">
            Each layer names the physical mechanism, failure mode, governing limit, and the exact
            measurement that would disprove our math model.
          </p>

          <figure className="sheet" style={{ marginTop: 22 }}>
            <img
              src="/assets/pts_six_layer_stack_25d.jpg"
              alt="2.5D architectural illustration of the six connected physical AI computing layers from GPU chip and routing switch to network rack, 3D cameras, robot controller, and safety console"
              style={{ width: "100%", height: "auto", display: "block", borderRadius: 2 }}
            />
            <figcaption className="figfoot">
              <p className="cap">
                <strong>Plate 01 · Six Connected Physical Layers:</strong> Chip memory, small-model
                routing, server network switches, 3D scene cameras, robot video control, and
                inside-the-model safety verification.
              </p>
              <span className="badge rust">6 Coupled Layers</span>
            </figcaption>
          </figure>

          <div className="grid g2" style={{ marginTop: 24 }}>
            {LAYERS.map((layer) => (
              <article key={layer.num} className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span className="badge rust">{layer.num}</span>
                  <span className="badge">limit: {layer.limit}</span>
                </div>
                <h3>{layer.title}</h3>
                <p>
                  <strong>What happens:</strong> {layer.happens}
                </p>
                <p>
                  <strong>Why it breaks:</strong> {layer.breaks}
                </p>
                <p>
                  <strong>Solution modeled:</strong> {layer.solution}
                </p>
                <div className="notice falsifier" style={{ marginTop: 4, padding: "10px 12px" }}>
                  <p style={{ fontSize: 14, color: "var(--ink)" }}>
                    <strong>Disproof test:</strong> {layer.disproof}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: Production Software Architecture & Security */}
      <section id="architecture" className="band">
        <div className="wrap">
          <p className="eyebrow">Section 03 · Deployed Software &amp; Security</p>
          <h2 style={{ marginTop: 8 }}>Production Software Architecture</h2>
          <p className="lead">
            The platform runs as two isolated non-root containers backed by durable tamper-evident
            storage, token-checked writes, and automated deployment manifests.
          </p>

          <figure className="sheet" style={{ marginTop: 22 }}>
            <img
              src="/assets/pts_prod_security_arch_25d.jpg"
              alt="2.5D architectural illustration of the locked-down production deployment boundary from browser and non-root proxy to token-checked private server, linked-block audit database, and telemetry console"
              style={{ width: "100%", height: "auto", display: "block", borderRadius: 2 }}
            />
            <figcaption className="figfoot">
              <p className="cap">
                <strong>Plate 02 · Production Security Boundary:</strong> Browser traffic enters
                only the non-root frontend proxy, keeping the token-checked backend, linked SHA-256
                ledger, and metrics server on a private internal network.
              </p>
              <span className="badge ok">Private Backend</span>
            </figcaption>
          </figure>

          <div className="sheet" style={{ marginTop: 20 }}>
            <ProductionArchitectureSvg />
            <div className="figfoot">
              <p className="cap">
                Same-origin runtime proxying keeps the FastAPI server off the public internet.
                Bearer-token checks protect write endpoints when PTS_AUTH_MODE=token is enabled.
              </p>
              <span className="badge ok">30/30 HTTP 200 · 105.8 RPS</span>
            </div>
          </div>

          <div className="grid g2" style={{ marginTop: 24 }}>
            <article className="card">
              <span className="badge">FRONTEND CONTAINER</span>
              <h3>Non-Root Next.js Runtime Proxy</h3>
              <p>
                The web interface runs as a non-root Linux user. Browser requests call the
                same-origin proxy route (<code>/api/v1/[...path]</code>), which forwards traffic
                over a private container network to <code>PTS_BACKEND_URL</code>.
              </p>
            </article>
            <article className="card">
              <span className="badge">BACKEND CONTAINER</span>
              <h3>Token-Checked FastAPI &amp; Metrics</h3>
              <p>
                Write endpoints require a valid bearer token or <code>X-PTS-API-Key</code> when{" "}
                <code>PTS_AUTH_MODE=token</code> is set. Records isolate by{" "}
                <code>workspace_id</code>, and Prometheus scrapes live counters at{" "}
                <code>/metrics</code>.
              </p>
            </article>
            <article className="card">
              <span className="badge ok">DURABLE STORAGE</span>
              <h3>SQLite Write-Ahead Log &amp; SHA-256 Chain</h3>
              <p>
                Every calculation, decision, and review persists in SQLite Write-Ahead Log (WAL)
                mode. Each record links to the previous SHA-256 fingerprint so any 1-byte edit fails
                offline verification.
              </p>
            </article>
            <article className="card">
              <span className="badge">CI/CD &amp; DEPLOYMENT</span>
              <h3>Docker Compose, Kubernetes &amp; Load Check</h3>
              <p>
                Automated checks run in <code>.github/workflows/ci.yml</code> and{" "}
                <code>release.yml</code>. Deployment files live in{" "}
                <code>deploy/docker-compose.prod.yml</code> and{" "}
                <code>deploy/k8s/deployment.yaml</code>. Load testing returned 30/30 HTTP 200 at
                105.8 requests/sec and 17.5 ms median wait.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Section 4: Operational Workflow */}
      <section id="workflow" className="band band-sand">
        <div className="wrap">
          <p className="eyebrow">Section 04 · Operator Workflow</p>
          <h2 style={{ marginTop: 8 }}>From Model Check to Safe Staged Rollout</h2>
          <p className="lead">
            Operators run four repeatable stages before changing serving pools, routing thresholds,
            network settings, or robot control models.
          </p>

          <figure className="sheet" style={{ marginTop: 22 }}>
            <img
              src="/assets/pts_preflight_rollback_25d.jpg"
              alt="2.5D architectural illustration of five pre-flight verification pillars feeding four staged fleet rollout tiers with an automatic rust-colored return track on fault"
              style={{ width: "100%", height: "auto", display: "block", borderRadius: 2 }}
            />
            <figcaption className="figfoot">
              <p className="cap">
                <strong>Plate 03 · Pre-Flight Gate &amp; Automatic Rollback Loop:</strong> Five
                verification checks gate staged rollout (0% → 5% → 25% → 100%) with an automatic
                return path to 0% on any live limit breach.
              </p>
              <span className="badge rust">Staged Rollout</span>
            </figcaption>
          </figure>

          <div className="sheet" style={{ marginTop: 20 }}>
            <RollbackControlLoopSvg />
            <div className="figfoot">
              <p className="cap">
                Traffic advances only when live wait and drop limits hold. Any breach reverts
                traffic automatically and saves a signed incident report.
              </p>
              <span className="badge rust">Auto-Rollback on Breach</span>
            </div>
          </div>

          <div className="grid g4" style={{ marginTop: 24 }}>
            <article className="card">
              <span className="badge">STAGE 01</span>
              <h3>Calculate &amp; Sign</h3>
              <p>
                Run the coupled wait breakdown in <Link href="/pipeline">/pipeline</Link> and compare
                24 cost-versus-wait options in <Link href="/optimizer">/optimizer</Link>. Every run
                writes a linked SHA-256 receipt.
              </p>
            </article>
            <article className="card">
              <span className="badge">STAGE 02</span>
              <h3>Gate &amp; Fault Check</h3>
              <p>
                Pass all 5 mandatory checks in <Link href="/decision">/decision</Link>. Any failure
                locks launch. Run 6 fault scenarios in <Link href="/chaos">/chaos</Link> to inspect
                cross-layer impact.
              </p>
            </article>
            <article className="card">
              <span className="badge">STAGE 03</span>
              <h3>Canary &amp; Auto-Revert</h3>
              <p>
                Promote through 0% Shadow, 5% Canary, 25% Regional, and 100% Fleet in{" "}
                <Link href="/rollout">/rollout</Link>. Limit breaches revert traffic automatically.
              </p>
            </article>
            <article className="card">
              <span className="badge">STAGE 04</span>
              <h3>Cluster Calibration</h3>
              <p>
                Capture live logs with <code>capture_vllm_trace.py</code>,{" "}
                <code>capture_dcgm_nic.py</code>, and <code>replay_wam_stream.py</code>. Flag drift
                beyond 15% tolerance.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Section 5: Next 3-5 Years (2027-2031) Outlook & Commercial Opportunities */}
      <section id="horizon-outlook" className="band">
        <div className="wrap">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
            <p className="eyebrow" style={{ margin: 0 }}>
              Section 05 · Next 3–5 Years (2027–2031)
            </p>
            <span className="badge rust">[3–5 Year Outlook]</span>
          </div>
          <h2 style={{ marginTop: 8 }}>
            Next 3–5 Years (2027–2031): Where the Field Is Headed &amp; Commercial Opportunities
          </h2>
          <p className="lead">
            This section gives forward-looking engineering and commercial projections for 2027–2031.
            It is clearly separated from verified software checks and published paper measurements.
          </p>

          <div className="grid g2" style={{ marginTop: 22 }}>
            <article className="card">
              <span className="badge ok">SHRINKING LIMITS (2027–2031)</span>
              <h3>What Hardware &amp; Software Gains Will Cut</h3>
              <p>
                Faster stacked chip memory will read stored model numbers more quickly. Four-bit and
                lower-precision weights will shrink the bytes moved for every output word. Tighter
                optical server links will copy saved conversation memory between racks with less
                cable delay. Together, these advances will cut the raw dollar cost per million
                output words.
              </p>
            </article>
            <article className="card">
              <span className="badge rust">PERMANENT WALLS THROUGH 2031</span>
              <h3>Which Physical &amp; Math Limits Stay Fixed</h3>
              <p>
                Four hard limits will remain. Multi-layer coupling still stalls serving when switch
                queues or memory pages lag behind faster chips. Switch congestion alerts still
                arrive one cable round-trip late. Moving robots still face a fixed 100 millisecond
                control deadline. Any frozen linear safety monitor left inside training can still be
                rotated away by gradient updates.
              </p>
            </article>
          </div>

          <div className="sheet" style={{ marginTop: 22 }}>
            <HorizonOutlookSvg />
            <div className="figfoot">
              <p className="cap">
                <strong>[3–5 Year Outlook]</strong> As raw chip cost per word drops, enterprise
                budgets shift toward cross-layer release gating, queue verification, edge timing
                audits, and tamper-proof safety ledgers.
              </p>
              <span className="badge rust">[3–5 Year Outlook]</span>
            </div>
          </div>

          <div className="grid g2" style={{ marginTop: 24 }}>
            <article className="card">
              <span className="badge rust">PER-CLUSTER SOFTWARE LICENSE</span>
              <h3>1. Coupled Serving &amp; Routing Gate</h3>
              <p>
                <strong>Buyer:</strong> Cloud AI platform teams and large software firms.{" "}
                <strong>Risk cut:</strong> Cuts wasted large-model spend by over 70% while blocking
                tail-wait breaches. <strong>Moat:</strong> Plain dashboards log metrics after
                failure; this gate computes cross-layer break-even points before rollout.
              </p>
            </article>
            <article className="card">
              <span className="badge rust">PER-CLUSTER SOFTWARE LICENSE</span>
              <h3>2. Pause-Storm &amp; Switch Queue Verifier</h3>
              <p>
                <strong>Buyer:</strong> Data-center network operators and private AI cloud
                providers. <strong>Risk cut:</strong> Stops switch pause storms that freeze hundreds
                of linked racks during traffic spikes. <strong>Moat:</strong> Packet counters show
                drops after overflow; coupled queue math predicts the storm threshold early.
              </p>
            </article>
            <article className="card">
              <span className="badge">PRE-FLIGHT COMPLIANCE AUDIT</span>
              <h3>3. Edge 3D &amp; Robot Pre-Flight Auditor</h3>
              <p>
                <strong>Buyer:</strong> Warehouse robotics, drone, and autonomous-vehicle teams.{" "}
                <strong>Risk cut:</strong> Prevents edge memory crashes and missed 100 millisecond
                control deadlines before field trials. <strong>Moat:</strong> Device logs only
                record crashes after hardware fails; pre-flight checks verify pruning and memory
                caps together.
              </p>
            </article>
            <article className="card">
              <span className="badge ok">MANAGED SAFETY &amp; VERIFICATION SERVICE</span>
              <h3>4. Tamper-Proof AI Safety &amp; Receipt Ledger</h3>
              <p>
                <strong>Buyer:</strong> Healthcare, finance, and regulated enterprise compliance
                teams. <strong>Risk cut:</strong> Catches hidden safety detector drift and proves
                exact release settings to auditors. <strong>Moat:</strong> Plain logs can be edited
                and miss rotated inner signals; linked SHA-256 receipts plus refitted checks cannot
                be faked.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Section 6: Honest Evidence Boundary */}
      <section id="evidence-boundary" className="band band-sand">
        <div className="wrap">
          <p className="eyebrow">Section 06 · Honest Evidence Boundary</p>
          <h2 style={{ marginTop: 8 }}>Verified Today vs. Not Yet Run</h2>
          <p className="lead">
            Passing software tests and repeatable math labs never replace physical measurements on
            live AI servers or independent human review.
          </p>

          <div className="sheet" style={{ marginTop: 24 }}>
            <EvidenceBoundarySvg />
            <div className="figfoot">
              <p className="cap">
                Green bars show automated software checks verified in this repository. Dashed rows
                show live hardware and human sign-off gates that remain unrun.
              </p>
              <span className="badge warn">hardware_validated: false</span>
            </div>
          </div>

          <div className="tbl-wrap" style={{ marginTop: 24 }}>
            <table>
              <thead>
                <tr>
                  <th>Verification Area</th>
                  <th>Status</th>
                  <th>Verified Evidence or Remaining Gate</th>
                </tr>
              </thead>
              <tbody>
                {EVIDENCE_ROWS.map((row) => (
                  <tr key={row.area}>
                    <td>{row.area}</td>
                    <td>
                      <span className={`badge ${row.ok ? "ok" : "warn"}`}>{row.status}</span>
                    </td>
                    <td className="mono" style={{ fontSize: 14 }}>
                      {row.detail}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid g3" style={{ marginTop: 24 }}>
            <div className="ghostcard">
              <span className="ghosttag">RULE 01 · HARDWARE</span>
              <h3>Simulation Is Not Live Silicon</h3>
              <p>
                Repeatable Python math checks formula consistency. Real AI server chip counters and
                switch traces remain NOT_RUN.
              </p>
            </div>
            <div className="ghostcard">
              <span className="ghosttag">RULE 02 · LEDGER</span>
              <h3>Tamper-Proof Is Not Physically Proven</h3>
              <p>
                A valid SHA-256 chain proves a receipt was not edited after creation. It does not
                prove hardware behavior on a new cluster.
              </p>
            </div>
            <div className="ghostcard">
              <span className="ghosttag">RULE 03 · REVIEW</span>
              <h3>Draft Until Human Sign-Off</h3>
              <p>
                Every artifact remains draft_awaiting_meaning_review with claims_allowed: false
                until a human reviewer signs off in /evidence.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
