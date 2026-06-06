import React, { useState, useEffect } from "react";
import Icon from "./Icon";
import { AISummaryCard } from "./Views";
import { relDay, stripHtml } from "../lib/store";
import { toast } from "./Toast";

function preview(html, n = 150) {
  const t = stripHtml(html).replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n) + "…" : t;
}

const TABS = [
  { id: "documents", label: "Notes", icon: "doc" },
  { id: "summary", label: "AI Summary", icon: "sparkles" },
  { id: "problems", label: "Problems", icon: "target" },
];

export default function TopicView({ topic, tab, actions, h }) {
  const [regen, setRegen] = useState(false);

  const probs = topic.problems || [];
  const docs = topic.documents || [];
  const stale = topic.summary && topic.summary.docCount !== docs.length;
  const counts = { documents: docs.length, problems: probs.length };

  const fetchSummary = async () => {
    if (docs.length === 0) return;
    setRegen(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "summary",
          data: {
            topicName: topic.name,
            notes: docs.map((d) => ({ title: d.title || "Untitled", content: stripHtml(d.content || "") })),
            problems: probs.map((p) => ({ title: p.title || "Untitled", notes: stripHtml(p.notes || "") })),
          },
        }),
      });
      const data = await res.json();
      if (data.summary) {
        h.setSummary(data.summary);
        toast("Summary updated");
      } else {
        toast("AI error: " + (data.error || "unknown"));
      }
    } catch {
      toast("Failed to fetch summary");
    } finally {
      setRegen(false);
    }
  };

  // Reset regen state when topic changes
  useEffect(() => { setRegen(false); }, [topic.id]);

  return (
    <div className="main-inner fade-in">
      <div className="topbar">
        <div className="crumb">
          <span>{topic.emoji} {topic.name}</span>
        </div>
        <div className="topbar-actions">
          <button className="btn btn-sm" onClick={() => actions.nav({ type: "today" })}>
            <Icon name="today" size={14} /> Today
          </button>
        </div>
      </div>

      <div className="page-head tight">
        <div className="page-title">
          <span className="page-emoji">{topic.emoji}</span> {topic.name}
        </div>
        <div className="page-meta">
          <span><Icon name="doc" size={13} /> {docs.length} {docs.length === 1 ? "note" : "notes"}</span>
          <span><Icon name="target" size={13} /> {probs.length} {probs.length === 1 ? "problem" : "problems"}</span>
        </div>
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={"tab" + (tab === t.id ? " active" : "")}
            onClick={() => actions.openTopic(topic.id, t.id)}
          >
            <Icon name={t.icon} size={14} /> {t.label}
            {counts[t.id] > 0 && <span className="tcount">{counts[t.id]}</span>}
          </button>
        ))}
      </div>

      <div style={{ marginTop: 22 }}>
        {tab === "documents" && <DocsTab docs={docs} h={h} />}
        {tab === "summary" && (
          <>
            {stale && !regen && (
              <div
                className="card card-pad"
                style={{ marginBottom: 14, display: "flex", alignItems: "center", gap: 10, background: "var(--med-bg)", borderColor: "transparent" }}
              >
                <Icon name="refresh" size={15} style={{ color: "var(--med)" }} />
                <span style={{ fontSize: 13.5, color: "var(--text-2)" }}>Notes changed since last summary.</span>
                <button className="btn btn-sm btn-primary" style={{ marginLeft: "auto" }} onClick={fetchSummary}>
                  Regenerate
                </button>
              </div>
            )}
            <AISummaryCard
              summary={topic.summary}
              regenerating={regen}
              onRegenerate={fetchSummary}
              docCount={docs.length}
            />
          </>
        )}
        {tab === "problems" && <ProblemsTab probs={probs} h={h} />}
      </div>
    </div>
  );
}

function DocsTab({ docs, h }) {
  return (
    <div className="doc-grid">
      {docs.map((d) => (
        <button className="doc-card" key={d.id} onClick={() => h.openDoc(d.id)}>
          <div className="dc-icon">📝</div>
          <div className="dc-title hand">{d.title || "Untitled"}</div>
          <div className="dc-prev hand">{preview(d.content) || "Empty note"}</div>
          <div className="dc-foot">
            <span>{relDay(d.updatedAt || d.createdAt)}</span>
          </div>
        </button>
      ))}
      <button className="add-card" onClick={() => h.addDocument()}>
        <Icon name="plus" size={15} /> New note
      </button>
    </div>
  );
}

function ProblemsTab({ probs, h }) {
  if (probs.length === 0) {
    return (
      <div className="empty">
        <div className="ei">🧩</div>
        <h4>No problems yet</h4>
        <p>Paste the link, write comments, drop your code. No friction.</p>
        <button className="btn btn-primary" onClick={() => h.addProblem()}>
          <Icon name="plus" size={14} /> Add a problem
        </button>
      </div>
    );
  }
  return (
    <div className="doc-grid">
      {probs.map((p) => (
        <button className="doc-card" key={p.id} onClick={() => h.openProblem(p.id)}>
          <div className="dc-icon">🧩</div>
          <div className="dc-title hand">{p.title || "Untitled"}</div>
          <div className="dc-prev hand">{preview(p.notes) || "No notes yet"}</div>
          <div className="dc-foot">
            <span>{relDay(p.updatedAt || p.createdAt)}</span>
            {p.code && <span className="emb"><Icon name="code" size={12} /> code</span>}
            {p.link && <span className="emb"><Icon name="link" size={12} /> link</span>}
          </div>
        </button>
      ))}
      <button className="add-card" onClick={() => h.addProblem()}>
        <Icon name="plus" size={15} /> New problem
      </button>
    </div>
  );
}
