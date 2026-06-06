import React, { useState, useEffect, useRef, useMemo } from "react";
import Icon from "./Icon";

export function CommandPalette({ state, onClose, actions, currentTopicId }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    setTimeout(() => inputRef.current && inputRef.current.focus(), 30);
  }, []);

  const items = useMemo(() => {
    const out = [];
    if (currentTopicId) {
      out.push({ group: "Actions", icon: "doc", label: "New note in this topic", run: () => actions.addDocInTopic(currentTopicId) });
      out.push({ group: "Actions", icon: "target", label: "New problem in this topic", run: () => actions.addProblemInTopic(currentTopicId) });
    }
    out.push({ group: "Actions", icon: "today", label: "Go to Today", run: () => actions.nav({ type: "today" }) });
    out.push({ group: "Actions", icon: "refresh", label: "Go to Revision", run: () => actions.nav({ type: "revision" }) });

    state.topics.forEach((t) =>
      out.push({ group: "Topics", icon: null, emoji: t.emoji, label: t.name, sub: `${(t.documents || []).length + (t.problems || []).length} items`, run: () => actions.openTopic(t.id) })
    );
    state.topics.forEach((t) =>
      (t.documents || []).forEach((d) =>
        out.push({ group: "Notes", icon: "doc", label: d.title || "Untitled note", sub: t.name, run: () => actions.openDoc(t.id, d.id) })
      )
    );
    state.topics.forEach((t) =>
      (t.problems || []).forEach((p) =>
        out.push({ group: "Problems", icon: "target", label: p.title || "Untitled problem", sub: t.name, run: () => actions.openProblem(t.id, p.id) })
      )
    );
    return out;
  }, [state, currentTopicId, actions]);

  const filtered = useMemo(() => {
    if (!q.trim()) return items.filter((i) => i.group === "Actions" || i.group === "Topics");
    const ql = q.toLowerCase();
    return items.filter((i) => (i.label + " " + (i.sub || "") + " " + i.group).toLowerCase().includes(ql)).slice(0, 40);
  }, [q, items]);

  useEffect(() => { setSel(0); }, [q]);

  useEffect(() => {
    const el = listRef.current && listRef.current.querySelector(".cmd-item.sel");
    if (el) el.scrollIntoView({ block: "nearest" });
  }, [sel]);

  const groups = [];
  let last = null;
  filtered.forEach((it, i) => {
    if (it.group !== last) { groups.push({ label: it.group, items: [] }); last = it.group; }
    groups[groups.length - 1].items.push({ ...it, idx: i });
  });

  const onKey = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(filtered.length - 1, s + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
    else if (e.key === "Enter") {
      e.preventDefault();
      const it = filtered[sel];
      if (it) { it.run(); onClose(); }
    } else if (e.key === "Escape") onClose();
  };

  return (
    <div className="scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cmd">
        <div className="cmd-input-wrap">
          <Icon name="search" size={18} style={{ color: "var(--text-3)" }} />
          <input
            ref={inputRef}
            className="cmd-input"
            value={q}
            placeholder="Search topics, notes, problems…"
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
          />
          <span className="kbd">esc</span>
        </div>
        <div className="cmd-list" ref={listRef}>
          {filtered.length === 0 && (
            <div style={{ padding: "26px 16px", textAlign: "center", color: "var(--text-3)", fontSize: 14 }}>
              No matches for "{q}"
            </div>
          )}
          {groups.map((g, gi) => (
            <div key={gi}>
              <div className="cmd-group-label">{g.label}</div>
              {g.items.map((it) => (
                <div
                  key={it.idx}
                  className={"cmd-item" + (it.idx === sel ? " sel" : "")}
                  onMouseEnter={() => setSel(it.idx)}
                  onClick={() => { it.run(); onClose(); }}
                >
                  <span className="ci-ico">{it.emoji ? it.emoji : <Icon name={it.icon} size={15} />}</span>
                  <span>{it.label}</span>
                  {it.sub && <span className="ci-sub">{it.sub}</span>}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
