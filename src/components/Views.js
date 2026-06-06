import React, { useMemo, useState, useEffect, useRef } from "react";
import Icon from "./Icon";
import { toast } from "./Toast";
import {
  relDay,
  revisionItems,
  daysSince,
  daysAgoTs,
  lastTouch,
  stripHtml,
} from "../lib/store";

// ---------- Daily brief cache (per calendar day) ----------
const BRIEF_KEY = "dsa-daily-brief";
const todayStr = () => new Date().toISOString().slice(0, 10);

function getBriefCache() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(BRIEF_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw);
    return c.date === todayStr() ? c.notes : null;
  } catch { return null; }
}

function setBriefCache(notes) {
  try {
    localStorage.setItem(BRIEF_KEY, JSON.stringify({ date: todayStr(), notes }));
  } catch {}
}

// ---------- AI one-pager summary ----------
export function AISummaryCard({ summary, regenerating, onRegenerate, docCount }) {
  if (regenerating) {
    return (
      <div className="ai-card">
        <div className="ai-head">
          <span className="ai-badge"><Icon name="sparkles" size={13} /> AI Summary</span>
          <span className="ai-meta">Reading {docCount} note{docCount === 1 ? "" : "s"}…</span>
        </div>
        <div className="ai-thinking">
          <div className="ai-shimmer">
            <div className="shimmer-line" style={{ width: "92%" }} />
            <div className="shimmer-line" style={{ width: "78%" }} />
            <div className="shimmer-line" style={{ width: "85%" }} />
            <div className="shimmer-line" style={{ width: "60%" }} />
          </div>
        </div>
      </div>
    );
  }
  if (!summary) {
    return (
      <div className="empty">
        <div className="ei">✨</div>
        <h4>No summary yet</h4>
        {docCount > 0 ? (
          <>
            <p>Generate a bullet-point review sheet from your notes.</p>
            <button className="btn btn-primary" onClick={onRegenerate}>
              <Icon name="sparkles" size={14} /> Generate Summary
            </button>
          </>
        ) : (
          <p>Add at least one note first.</p>
        )}
      </div>
    );
  }
  return (
    <div className="ai-card fade-in">
      <div className="ai-head">
        <span className="ai-badge"><Icon name="sparkles" size={13} /> AI Summary</span>
        <span className="ai-meta">
          {summary.docCount} note{summary.docCount === 1 ? "" : "s"} · {relDay(summary.generatedAt)}
        </span>
        <button className="btn btn-sm btn-ghost" style={{ marginLeft: "auto" }} onClick={onRegenerate}>
          <Icon name="refresh" size={13} /> Regenerate
        </button>
      </div>
      <div className="ai-body hand">
        {summary.overview && <p className="ai-overview">{summary.overview}</p>}
        {summary.keyConcepts?.length > 0 && (
          <>
            <h4>Key concepts</h4>
            <ul>{summary.keyConcepts.map((c, i) => <li key={i}>{c}</li>)}</ul>
          </>
        )}
        {summary.complexity?.length > 0 && (
          <>
            <h4>Complexity</h4>
            <ul>{summary.complexity.map((c, i) => <li key={i}>{c}</li>)}</ul>
          </>
        )}
        {summary.pitfalls?.length > 0 && (
          <>
            <h4>Watch out</h4>
            <ul>{summary.pitfalls.map((c, i) => <li key={i}>{c}</li>)}</ul>
          </>
        )}
        {summary.problems?.length > 0 && (
          <>
            <h4>Problems</h4>
            <div className="ai-tags">
              {summary.problems.map((p, i) => <span key={i} className="chip">{p}</span>)}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ---------- a single revise row ----------
export function ReviseItem({ it, actions }) {
  const stale = daysSince(it.last) >= 3;
  const open = () =>
    it.kind === "note"
      ? actions.openDoc(it.topic.id, it.ref.id)
      : actions.openProblem(it.topic.id, it.ref.id);
  return (
    <div className="rev-item" onClick={open}>
      <span className="ri-emoji">{it.kind === "note" ? "📝" : "🧩"}</span>
      <div className="ri-main">
        <div className="ri-title">
          {it.ref.title || (it.kind === "note" ? "Untitled note" : "Untitled problem")}
        </div>
        <div className="ri-sub">
          {it.topic.emoji} {it.topic.name} · {relDay(it.last).toLowerCase()}
        </div>
      </div>
      <span className={"ri-age" + (stale ? " stale" : "")}>{daysSince(it.last)}d</span>
      <button
        className="rev-done"
        title="Mark reviewed"
        onClick={(e) => {
          e.stopPropagation();
          actions.reviewItem(it.kind, it.topic.id, it.ref.id);
          toast("Marked reviewed");
        }}
      >
        <Icon name="check" size={15} sw={2} />
      </button>
    </div>
  );
}

// ---------- Topic summary card ----------
function TopicSummaryCard({ topic, actions }) {
  const { summary } = topic;
  const docCount = (topic.documents || []).length;
  const probCount = (topic.problems || []).length;

  if (!summary) {
    if (docCount === 0 && probCount === 0) return null;
    return (
      <div className="rev-topic-card">
        <div className="rtc-head">
          <span className="rtc-emoji">{topic.emoji}</span>
          <span className="rtc-name">{topic.name}</span>
          <span className="rtc-count">{docCount} note{docCount !== 1 ? "s" : ""} · {probCount} problem{probCount !== 1 ? "s" : ""}</span>
        </div>
        <div className="rtc-no-summary">
          No AI summary yet —{" "}
          <button className="link-btn" onClick={() => actions.openTopic(topic.id, "summary")}>
            generate one
          </button>
          {" "}from the topic's AI Summary tab.
        </div>
      </div>
    );
  }

  return (
    <div className="rev-topic-card fade-in">
      <div className="rtc-head">
        <span className="rtc-emoji">{topic.emoji}</span>
        <span className="rtc-name">{topic.name}</span>
        <span className="rtc-count">{docCount} note{docCount !== 1 ? "s" : ""} · {probCount} problem{probCount !== 1 ? "s" : ""}</span>
        <button className="link-btn rtc-open" onClick={() => actions.openTopic(topic.id)}>Open →</button>
      </div>
      {summary.overview && <p className="rtc-overview">{summary.overview}</p>}
      {summary.keyConcepts?.length > 0 && (
        <ul className="rtc-bullets">
          {summary.keyConcepts.map((c, i) => <li key={i}>{c}</li>)}
        </ul>
      )}
      <div className="rtc-chips">
        {summary.complexity?.map((c, i) => <span key={i} className="chip chip-mono">{c}</span>)}
        {summary.pitfalls?.map((p, i) => <span key={i} className="chip chip-warn">⚠ {p}</span>)}
      </div>
    </div>
  );
}

// ---------- GLOBAL REVISION ----------
export function RevisionView({ state, actions }) {
  const [brief, setBrief] = useState(() => getBriefCache());
  const [briefLoading, setBriefLoading] = useState(false);
  const fetchedRef = useRef(false);

  const allItems = useMemo(() => revisionItems(state), [state]);
  const recentItems = useMemo(() => allItems.filter((i) => daysSince(i.last) <= 2), [allItems]);
  const dueItems = useMemo(() => allItems.filter((i) => daysSince(i.last) >= 2), [allItems]);
  const dueNotes = dueItems.filter((i) => i.kind === "note").slice(0, 12);
  const dueProblems = dueItems.filter((i) => i.kind === "problem").slice(0, 12);

  const studiedTopics = useMemo(() =>
    [...state.topics]
      .filter((t) => (t.documents || []).length > 0 || (t.problems || []).length > 0)
      .sort((a, b) => (b.summary?.generatedAt || 0) - (a.summary?.generatedAt || 0)),
    [state.topics]
  );

  const fetchBrief = (force = false) => {
    if (briefLoading) return;
    if (!force && getBriefCache()) return;
    const hasContent = allItems.length > 0;
    if (!hasContent) return;
    setBriefLoading(true);
    const toPayload = (items, maxContent) =>
      items.slice(0, 10).map((i) => ({
        kind: i.kind,
        topicName: i.topic.name,
        title: i.ref.title,
        content: stripHtml(i.kind === "note" ? i.ref.content : i.ref.notes || "").slice(0, maxContent),
      }));
    fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "revision",
        data: { recentItems: toPayload(recentItems, 450), dueItems: toPayload(dueItems, 120) },
      }),
    })
      .then((r) => r.json())
      .then((d) => { if (d.notes) { setBrief(d.notes); setBriefCache(d.notes); } })
      .catch(console.error)
      .finally(() => setBriefLoading(false));
  };

  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    if (!getBriefCache()) fetchBrief();
  }, []);

  return (
    <div className="main-inner fade-in">
      <div className="page-head">
        <div className="page-title">Revision</div>
        <div className="page-sub">Quick scan of what you've learned.</div>
      </div>

      {/* Daily handwritten brief */}
      <div className="daily-brief-card">
        <div className="db-header">
          <span className="db-title">✏️ Today's revision brief</span>
          <button
            className="btn btn-sm btn-ghost"
            onClick={() => fetchBrief(true)}
            disabled={briefLoading}
            title="Refresh brief"
          >
            <Icon name="refresh" size={12} className={briefLoading ? "spin" : ""} />
            {briefLoading ? " Generating…" : " Refresh"}
          </button>
        </div>
        {briefLoading ? (
          <div className="ai-shimmer" style={{ padding: "8px 0" }}>
            <div className="shimmer-line" style={{ width: "88%" }} />
            <div className="shimmer-line" style={{ width: "72%" }} />
            <div className="shimmer-line" style={{ width: "80%" }} />
          </div>
        ) : brief ? (
          <div className="db-body">{brief}</div>
        ) : allItems.length === 0 ? (
          <div className="db-hint">Add some notes and come back — your daily brief will appear here.</div>
        ) : (
          <div className="db-hint">
            No brief for today yet.{" "}
            <button className="link-btn" onClick={() => fetchBrief(true)}>Generate now</button>
          </div>
        )}
      </div>

      {studiedTopics.length === 0 ? (
        <div className="empty">
          <div className="ei">📚</div>
          <h4>Nothing here yet</h4>
          <p>Add notes or problems to a topic and come back to revise.</p>
        </div>
      ) : (
        <>
          <div className="sec-head">
            <h3>Your topics</h3>
            <span className="sec-line" />
          </div>
          <div className="rev-topic-list">
            {studiedTopics.map((t) => (
              <TopicSummaryCard key={t.id} topic={t} actions={actions} />
            ))}
          </div>
        </>
      )}

      {dueItems.length > 0 && (
        <>
          <div className="sec-head" style={{ marginTop: 32 }}>
            <h3>Due for review</h3>
            <span className="sec-line" />
          </div>
          <div className="rev-cols">
            <div className="rev-col">
              <h3><Icon name="doc" size={14} /> Notes <span className="badge">{dueNotes.length}</span></h3>
              {dueNotes.length === 0 ? (
                <div className="hint">No notes due.</div>
              ) : (
                dueNotes.map((it) => <ReviseItem key={it.ref.id} it={it} actions={actions} />)
              )}
            </div>
            <div className="rev-col">
              <h3><Icon name="target" size={14} /> Problems <span className="badge">{dueProblems.length}</span></h3>
              {dueProblems.length === 0 ? (
                <div className="hint">No problems due.</div>
              ) : (
                dueProblems.map((it) => <ReviseItem key={it.ref.id} it={it} actions={actions} />)
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ---------- TODAY ----------
export function TodayView({ state, actions }) {
  const hr = new Date().getHours();
  const greet = hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";
  const dateStr = new Date().toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric",
  });

  const items = revisionItems(state);
  const due = items.filter((i) => daysSince(i.last) >= 2);

  const recent = [];
  state.topics.forEach((t) => {
    (t.documents || []).forEach((d) =>
      recent.push({ kind: "note", topic: t, ref: d, last: lastTouch(d) })
    );
    (t.problems || []).forEach((p) =>
      recent.push({ kind: "problem", topic: t, ref: p, last: lastTouch(p) })
    );
  });
  recent.sort((a, b) => b.last - a.last);

  const thisWeek = (() => {
    let n = 0;
    const wk = daysAgoTs(7);
    state.topics.forEach((t) => {
      (t.documents || []).forEach((d) => { if ((d.updatedAt || d.createdAt) >= wk) n++; });
      (t.problems || []).forEach((p) => { if ((p.updatedAt || p.createdAt) >= wk) n++; });
    });
    return n;
  })();

  return (
    <div className="main-inner fade-in">
      <div className="page-head">
        <div className="page-title">{greet} 👋</div>
        <div className="page-sub">{dateStr} · {state.goal?.role}</div>
      </div>

      <div className="stat-grid" style={{ gridTemplateColumns: "repeat(2,1fr)" }}>
        <div className="stat">
          <div className="stat-val">{due.length}</div>
          <div className="stat-label">To revise</div>
        </div>
        <div className="stat">
          <div className="stat-val">{thisWeek}</div>
          <div className="stat-label">Touched this week</div>
        </div>
      </div>

      <div className="sec-head">
        <h3>Revise now</h3>
        <span className="sec-line" />
        {due.length > 0 && (
          <button className="btn btn-sm btn-ghost sec-act" onClick={() => actions.nav({ type: "revision" })}>
            See all <Icon name="chevron" size={12} />
          </button>
        )}
      </div>
      {due.length === 0 ? (
        <div className="card card-pad" style={{ color: "var(--text-2)", display: "flex", alignItems: "center", gap: 10 }}>
          <Icon name="check" size={16} style={{ color: "var(--easy)" }} /> Nothing stale — you're caught up.
        </div>
      ) : (
        <div>{due.slice(0, 4).map((it) => <ReviseItem key={it.ref.id} it={it} actions={actions} />)}</div>
      )}

      {recent.length > 0 && (
        <>
          <div className="sec-head">
            <h3>Pick up where you left off</h3>
            <span className="sec-line" />
          </div>
          <div className="doc-grid">
            {recent.slice(0, 4).map((it) => (
              <button
                className="doc-card"
                key={it.ref.id}
                onClick={() =>
                  it.kind === "note"
                    ? actions.openDoc(it.topic.id, it.ref.id)
                    : actions.openProblem(it.topic.id, it.ref.id)
                }
              >
                <div className="dc-icon">{it.kind === "note" ? "📝" : "🧩"}</div>
                <div className="dc-title hand">{it.ref.title || "Untitled"}</div>
                <div className="dc-foot">
                  <span>{it.topic.emoji} {it.topic.name}</span>
                  <span>· {relDay(it.last).toLowerCase()}</span>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
