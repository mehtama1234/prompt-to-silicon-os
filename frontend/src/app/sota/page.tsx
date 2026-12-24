"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Accent, TitleBlock } from "@/components/Chrome";
import { getSota, type PlaneId, type SotaTopicItem } from "@/lib/api";

const PLANE_TABS: { id: PlaneId; label: string }[] = [
  { id: "all", label: "All 144" },
  { id: "llm", label: "Large Model Serving (32)" },
  { id: "slm", label: "Small Model Routing (32)" },
  { id: "fabric", label: "Server Networks (32)" },
  { id: "mech_interp", label: "Model Internals (48)" },
];

function SotaContent() {
  const searchParams = useSearchParams();
  const initialPlane = searchParams.get("plane");
  const initialQuery = searchParams.get("q") || "";

  const [plane, setPlane] = useState<PlaneId>(
    initialPlane === "llm" ||
      initialPlane === "slm" ||
      initialPlane === "fabric" ||
      initialPlane === "mech_interp"
      ? initialPlane
      : "all"
  );
  const [limitFilter, setLimitFilter] = useState<string>("all");
  const [query, setQuery] = useState<string>(initialQuery);
  const [items, setItems] = useState<SotaTopicItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    getSota()
      .then((res) => {
        setItems(res.items || []);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load research catalog.");
      })
      .finally(() => setLoading(false));
  }, []);

  const fundamentalLimits = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (item.fundamental_limit) set.add(item.fundamental_limit);
    }
    return Array.from(set).sort();
  }, [items]);

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((topic) => (plane === "all" ? true : topic.plane === plane))
      .filter((topic) =>
        limitFilter === "all" ? true : topic.fundamental_limit === limitFilter
      )
      .map((topic) => {
        if (!q) return topic;
        const topicMatch =
          topic.topic.toLowerCase().includes(q) ||
          topic.core_why_question.toLowerCase().includes(q) ||
          topic.plane_label.toLowerCase().includes(q);
        if (topicMatch) return topic;
        const matchedSubs = (topic.subtopics || []).filter((sub) => {
          const hay = `${sub.name} ${sub.research_problem} ${sub.open_gap} ${(
            sub.solution_approaches || []
          ).join(" ")}`.toLowerCase();
          return hay.includes(q);
        });
        return { ...topic, subtopics: matchedSubs };
      })
      .filter((topic) => (topic.subtopics || []).length > 0);
  }, [items, plane, limitFilter, query]);

  const visibleSubtopicCount = useMemo(
    () => filteredTopics.reduce((acc, t) => acc + (t.subtopics?.length || 0), 0),
    [filteredTopics]
  );

  return (
    <>
      <section className="dk band band-tight">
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
            <div style={{ maxWidth: 720 }}>
              <p className="eyebrow">Sheet 03 / 09 · 144-Subtopic Research Catalog</p>
              <h1 style={{ marginTop: 8 }}>
                <Accent text="Every research frontier anchored to its *physical limit*." />
              </h1>
              <p className="lead">
                36 parent systems questions and 144 concrete subtopics across large model serving,
                small model routing, datacenter networking, and model internals. Filter by area,
                fundamental limit, or keyword.
              </p>
            </div>
            <TitleBlock
              sheet="SHEET 03 / 09"
              title="144-Subtopic Research Catalog"
              rev="REV 8.0"
              date="2026-12"
              status="36 TOPICS · 144 SUBS"
              dark
            />
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          {/* Controls Bar */}
          <div className="sheet" style={{ marginBottom: 24 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 14, alignItems: "center", justifyContent: "space-between" }}>
              <div className="seg" role="group" aria-label="Filter by engineering plane">
                {PLANE_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={plane === t.id}
                    data-testid={`sota-plane-${t.id}`}
                    onClick={() => setPlane(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <span className="badge num" data-testid="sota-count">
                Showing {visibleSubtopicCount} subtopics across {filteredTopics.length} topics
              </span>
            </div>

            <div className="grid g2" style={{ marginTop: 16 }}>
              <div>
                <label
                  htmlFor="sota-search"
                  className="eyebrow"
                  style={{ display: "block", marginBottom: 6 }}
                >
                  Instant Search
                </label>
                <input
                  id="sota-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search saved prompt memory, direct server memory copy, early queue marking, signed route check..."
                  data-testid="sota-search"
                />
              </div>

              <div>
                <label
                  htmlFor="sota-limit"
                  className="eyebrow"
                  style={{ display: "block", marginBottom: 6 }}
                >
                  Fundamental Limit
                </label>
                <select
                  id="sota-limit"
                  value={limitFilter}
                  onChange={(e) => setLimitFilter(e.target.value)}
                  data-testid="sota-limit-filter"
                >
                  <option value="all">All 6 fundamental limits</option>
                  {fundamentalLimits.map((lim) => (
                    <option key={lim} value={lim}>
                      {lim}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {loading && <p className="mono">Loading 144 research subtopics from backend…</p>}
          {error && (
            <div className="notice" style={{ borderColor: "var(--err)", color: "var(--err)" }}>
              <strong>Error:</strong> {error}
            </div>
          )}

          {!loading && !error && filteredTopics.length === 0 && (
            <div className="notice">
              No subtopics match your current filters. Clear the search box or switch back to All 144.
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            {filteredTopics.map((topic) => (
              <section key={topic.id} className="sheet" data-testid="sota-topic-group">
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    gap: 10,
                    paddingBottom: 12,
                    borderBottom: "1px solid var(--line)",
                  }}
                >
                  <div>
                    <p className="eyebrow">{topic.plane_label}</p>
                    <h2 style={{ fontSize: "clamp(20px, 2.2vw, 26px)", marginTop: 4 }}>
                      {topic.topic}
                    </h2>
                  </div>
                  <span className="badge rust">Limit: {topic.fundamental_limit}</span>
                </div>

                <p style={{ margin: "12px 0 18px", color: "var(--ink)", fontSize: 15 }}>
                  <strong>Core Why Question:</strong> {topic.core_why_question}
                </p>

                <div className="grid g2">
                  {(topic.subtopics || []).map((sub) => (
                    <article
                      key={`${topic.id}-${sub.name}`}
                      className="card"
                      data-testid="sota-subtopic-card"
                    >
                      <h3 style={{ fontSize: 19 }}>{sub.name}</h3>
                      <div>
                        <span className="eyebrow">Research Problem</span>
                        <p style={{ marginTop: 3, color: "var(--ink)" }}>{sub.research_problem}</p>
                      </div>
                      <div>
                        <span className="eyebrow">Solution Approaches</span>
                        <ul
                          style={{
                            margin: "4px 0 0",
                            paddingLeft: 18,
                            color: "var(--mute)",
                            fontSize: 14,
                          }}
                        >
                          {(sub.solution_approaches || []).map((app, i) => (
                            <li key={i}>{app}</li>
                          ))}
                        </ul>
                      </div>
                      <div style={{ borderTop: "1px solid var(--line)", paddingTop: 8, marginTop: "auto" }}>
                        <span className="eyebrow" style={{ color: "var(--rust)" }}>
                          Open Gap
                        </span>
                        <p style={{ marginTop: 3, fontSize: 14, color: "var(--ink)" }}>
                          {sub.open_gap}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export default function Sheet03SotaPage() {
  return (
    <Suspense fallback={<div className="wrap band">Loading 144-Subtopic Research Catalog…</div>}>
      <SotaContent />
    </Suspense>
  );
}
