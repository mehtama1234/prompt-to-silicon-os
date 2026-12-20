"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { getSota, type SotaTopicItem } from "@/lib/api";

export const NAV_SHEETS = [
  { href: "/", code: "01", label: "Overview", desc: "Prompt-to-Silicon stack, invariants & honesty gates" },
  { href: "/decision", code: "10", label: "Decision", desc: "Executive pre-flight deployment gate, 5-invariant radar & canary launch" },
  { href: "/chaos", code: "11", label: "Chaos", desc: "Fault-injection war room, 6-plane blast-radius map & post-mortem passport" },
  { href: "/pipeline", code: "06", label: "Pipeline", desc: "Coupled 3-plane waterfall & live telemetry calibration" },
  { href: "/optimizer", code: "07", label: "Optimizer", desc: "24-architecture Pareto frontier & A/B counterfactual diff" },
  { href: "/rollout", code: "08", label: "Rollout", desc: "Canary SLO watchdog, 4-stage progression & automatic rollback" },
  { href: "/mech-interp", code: "09", label: "Mech Interp", desc: "Causal microscope, MIB Track 2 localization & probe nullspace rotation" },
  { href: "/bench", code: "02", label: "5-Plane Bench", desc: "Live Zero-GPU calculators for LLM, SLM, Fabric, 3D & WAM MoT" },
  { href: "/sota", code: "03", label: "144-Subtopic SOTA", desc: "Searchable 36-topic, 144-subtopic systems & mech-interp atlas" },
  { href: "/evidence", code: "04", label: "Evidence & Audit", desc: "36 verified labs, SHA-256 ledger & meaning review" },
  { href: "/deck", code: "05", label: "Deck", desc: "Executive architecture briefing" },
] as const;

/** Renders "Plain text *italic accent*" as text with an <em>. */
export function Accent({ text }: { text: string }) {
  const bits = text.split("*");
  return (
    <>
      {bits.map((b, i) =>
        i % 2 ? <em key={i}>{b}</em> : <Fragment key={i}>{b}</Fragment>
      )}
    </>
  );
}

/** Architectural drawing TitleBlock SVG stamp. */
export function TitleBlock({
  sheet,
  title,
  rev = "REV 1.0",
  date = "2026-12",
  status = "ZERO-GPU SIM",
  dark = false,
}: {
  sheet: string;
  title: string;
  rev?: string;
  date?: string;
  status?: string;
  dark?: boolean;
}) {
  const stroke = dark ? "#e3b98f" : "#211a16";
  const subStroke = dark ? "#726356" : "#dccfba";
  const fg = dark ? "#fbf8f2" : "#211a16";
  const muted = dark ? "#e3b98f" : "#5e5045";
  const bg = dark ? "rgba(251,248,242,0.04)" : "#fbf8f2";

  return (
    <div className="tb" aria-label={`Drawing title block ${sheet}: ${title}`}>
      <svg
        viewBox="0 0 380 86"
        width="380"
        height="86"
        role="img"
        style={{ display: "block", maxWidth: "100%", height: "auto" }}
      >
        <rect
          x="1"
          y="1"
          width="378"
          height="84"
          rx="3"
          fill={bg}
          stroke={stroke}
          strokeWidth="1.5"
        />
        <line x1="1" y1="30" x2="379" y2="30" stroke={subStroke} strokeWidth="1" />
        <line x1="1" y1="58" x2="379" y2="58" stroke={subStroke} strokeWidth="1" />
        <line x1="230" y1="1" x2="230" y2="85" stroke={subStroke} strokeWidth="1" />
        <line x1="308" y1="30" x2="308" y2="85" stroke={subStroke} strokeWidth="1" />

        <text
          x="10"
          y="19"
          fill={muted}
          fontFamily="JetBrains Mono, monospace"
          fontSize="10"
          letterSpacing="0.8"
        >
          PROMPT-TO-SILICON OS
        </text>
        <text
          x="240"
          y="19"
          fill={muted}
          fontFamily="JetBrains Mono, monospace"
          fontSize="10"
          fontWeight="500"
        >
          {sheet}
        </text>

        <text
          x="10"
          y="48"
          fill={fg}
          fontFamily="Fraunces, Georgia, serif"
          fontSize="14"
        >
          {title.length > 29 ? `${title.slice(0, 28)}…` : title}
        </text>
        <text
          x="240"
          y="48"
          fill={fg}
          fontFamily="JetBrains Mono, monospace"
          fontSize="10"
        >
          {rev}
        </text>
        <text
          x="316"
          y="48"
          fill={fg}
          fontFamily="JetBrains Mono, monospace"
          fontSize="10"
        >
          {date}
        </text>

        <text
          x="10"
          y="75"
          fill={muted}
          fontFamily="JetBrains Mono, monospace"
          fontSize="10"
        >
          STATUS: {status}
        </text>
        <text
          x="240"
          y="75"
          fill={muted}
          fontFamily="JetBrains Mono, monospace"
          fontSize="10"
        >
          SCALE 1:1
        </text>
        <text
          x="316"
          y="75"
          fill={muted}
          fontFamily="JetBrains Mono, monospace"
          fontSize="10"
        >
          SI / MS
        </text>
      </svg>
    </div>
  );
}

interface SearchHit {
  id: string;
  kind: "SHEET" | "SUBTOPIC";
  title: string;
  subtitle: string;
  href: string;
}

export function Footer() {
  return (
    <footer className="ft dk">
      <div className="wrap">
        <div>
          <p className="eyebrow">Prompt-to-Silicon OS · Architectural Bench</p>
          <p style={{ margin: "8px 0 0", maxWidth: "56ch", color: "#ece4d5" }}>
            Traces one AI prompt from network transport through routing, disaggregated serving,
            remote memory fabric, and GPU silicon. All local runs are deterministic Zero-GPU
            simulations; live cluster validation remains unrun.
          </p>
          <p className="mono" style={{ margin: "10px 0 0", fontSize: 12, color: "#e3b98f" }}>
            Provenance: SHA-256 hash-chained receipts · Sense-to-Silicon drafting system
          </p>
        </div>
        <nav aria-label="Footer">
          <p className="eyebrow" style={{ marginBottom: 4 }}>
            Sheets
          </p>
          <ul>
            {NAV_SHEETS.map((n) => (
              <li key={n.href}>
                <Link href={n.href} prefetch={false}>
                  {n.code} · {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}

export function Chrome({ children }: { children: React.ReactNode }) {
  const current = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [sotaItems, setSotaItems] = useState<SotaTopicItem[]>([]);
  const [sotaLoaded, setSotaLoaded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [current]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!cmdOpen) return;
    const t = setTimeout(() => inputRef.current?.focus(), 20);
    if (!sotaLoaded) {
      getSota()
        .then((res) => {
          setSotaItems(res.items || []);
          setSotaLoaded(true);
        })
        .catch(() => {
          setSotaLoaded(true);
        });
    }
    return () => clearTimeout(t);
  }, [cmdOpen, sotaLoaded]);

  const hits = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    const sheetHits: SearchHit[] = NAV_SHEETS.filter(
      (s) =>
        !q ||
        s.label.toLowerCase().includes(q) ||
        s.desc.toLowerCase().includes(q) ||
        s.code.includes(q)
    ).map((s) => ({
      id: `sheet-${s.href}`,
      kind: "SHEET",
      title: `Sheet ${s.code} · ${s.label}`,
      subtitle: s.desc,
      href: s.href,
    }));

    const subtopicHits: SearchHit[] = [];
    for (const topic of sotaItems) {
      for (const sub of topic.subtopics || []) {
        const hay = `${topic.topic} ${topic.plane_label} ${sub.name} ${sub.research_problem} ${sub.open_gap}`.toLowerCase();
        if (!q || hay.includes(q)) {
          subtopicHits.push({
            id: `${topic.id}-${sub.name}`,
            kind: "SUBTOPIC",
            title: sub.name,
            subtitle: `${topic.plane_label} · ${topic.topic}`,
            href: `/sota?q=${encodeURIComponent(sub.name)}`,
          });
        }
        if (subtopicHits.length >= 24) break;
      }
      if (subtopicHits.length >= 24) break;
    }

    return [...sheetHits, ...subtopicHits];
  }, [query, sotaItems]);

  const jumpTo = (href: string) => {
    setCmdOpen(false);
    setQuery("");
    router.push(href);
  };

  return (
    <div className="s2s" data-testid="pts-root">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="hd dk">
        <div className="wrap">
          <Link className="brand" href="/" prefetch={false}>
            <span className="brand-mark" aria-hidden="true">
              P→S
            </span>
            <span>Prompt-to-Silicon OS</span>
          </Link>

          <div className="hd-right">
            <span className="draft-pill" data-testid="draft-badge">
              DRAFT_ONLY · unreviewed
            </span>
            <button
              type="button"
              className="cmd-btn"
              onClick={() => setCmdOpen(true)}
              aria-label="Open quick jump command palette"
              data-testid="cmd-open-btn"
            >
              <span>⌘K</span>
              <span>Jump</span>
            </button>
            <button
              className="menu-btn"
              type="button"
              aria-expanded={menuOpen}
              aria-controls="pts-nav"
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? "Close" : "Menu"}
            </button>
          </div>

          <nav aria-label="Primary" className={"nav-wrap" + (menuOpen ? " open" : "")}>
            <ul className="nav" id="pts-nav">
              {NAV_SHEETS.map((n) => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    prefetch={false}
                    aria-current={current === n.href ? "page" : undefined}
                  >
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        {children}
      </main>

      <Footer />

      {cmdOpen && (
        <div
          className="cmd-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Quick Jump Palette"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCmdOpen(false);
          }}
        >
          <div className="cmd-modal" data-testid="cmd-modal">
            <div className="cmd-head">
              <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                ⌘K
              </span>
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a sheet or search 144 SOTA subtopics..."
                aria-label="Search sheets and SOTA subtopics"
                style={{ border: 0, background: "transparent", minHeight: 34, padding: 0 }}
              />
              <button
                type="button"
                className="toggle"
                style={{ minHeight: 32, padding: "0 10px", fontSize: 12 }}
                onClick={() => setCmdOpen(false)}
              >
                ESC
              </button>
            </div>
            <ul className="cmd-list">
              {hits.length === 0 ? (
                <li style={{ padding: "16px 12px", color: "#5e5045", fontSize: 14 }}>
                  No matching sheet or subtopic. Try &ldquo;KV&rdquo;, &ldquo;EAGLE&rdquo;,
                  &ldquo;RoCE&rdquo;, or &ldquo;SAE&rdquo;.
                </li>
              ) : (
                hits.map((h) => (
                  <li key={h.id}>
                    <button
                      type="button"
                      className="cmd-item"
                      onClick={() => jumpTo(h.href)}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 500, fontSize: 14 }}>{h.title}</div>
                        <div style={{ fontSize: 12, color: "#5e5045" }}>{h.subtitle}</div>
                      </div>
                      <span className="badge" style={{ flexShrink: 0 }}>
                        {h.kind}
                      </span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
