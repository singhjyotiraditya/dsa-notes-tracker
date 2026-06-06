"use client";
import React, { useState, useRef, useEffect } from "react";
import Icon from "./Icon";
import { TOPIC_EMOJIS } from "../lib/store";
import { confirm } from "./Confirm";

export default function Sidebar({
  state,
  view,
  onNav,
  onOpenTopic,
  onAddTopic,
  onRenameTopic,
  onDeleteTopic,
  onReorderTopics,
  onPalette,
}) {
  const topics = [...state.topics].sort((a, b) => (a.order || 0) - (b.order || 0));

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editEmoji, setEditEmoji] = useState("📘");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [dragId, setDragId] = useState(null);
  const [dragOver, setDragOver] = useState(null);

  const inputRef = useRef(null);
  const skipBlur = useRef(false);

  useEffect(() => {
    if (editingId && inputRef.current) {
      inputRef.current.focus();
      if (editingId !== "__new__") inputRef.current.select();
    }
  }, [editingId]);

  const startNew = () => {
    setEditingId("__new__");
    setEditName("");
    setEditEmoji("📘");
    setShowEmojiPicker(false);
  };

  const startEdit = (t) => {
    setEditingId(t.id);
    setEditName(t.name);
    setEditEmoji(t.emoji || "📘");
    setShowEmojiPicker(false);
  };

  const commit = () => {
    const name = editName.trim();
    if (name) {
      if (editingId === "__new__") onAddTopic({ name, emoji: editEmoji });
      else onRenameTopic(editingId, name, editEmoji);
    }
    setEditingId(null);
    setShowEmojiPicker(false);
  };

  const cancel = () => { setEditingId(null); setShowEmojiPicker(false); };

  const onKey = (e) => {
    if (e.key === "Enter") { skipBlur.current = true; commit(); }
    else if (e.key === "Escape") { skipBlur.current = true; cancel(); }
  };

  const handleBlur = () => {
    if (skipBlur.current) { skipBlur.current = false; return; }
    commit();
  };

  // Drag handlers
  const handleDragStart = (e, id) => { setDragId(id); e.dataTransfer.effectAllowed = "move"; };
  const handleDragOver = (e, id) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; setDragOver(id); };
  const handleDrop = (e, toId) => {
    e.preventDefault();
    if (dragId && toId && dragId !== toId) onReorderTopics(dragId, toId);
    setDragId(null); setDragOver(null);
  };
  const handleDragEnd = () => { setDragId(null); setDragOver(null); };

  const renderEditRow = (id) => (
    <div key={id} className="topic-item-edit">
      <div className="tie-emoji-wrap">
        <button
          className="tie-emoji"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setShowEmojiPicker((p) => !p)}
          title="Change emoji"
        >
          {editEmoji}
        </button>
        {showEmojiPicker && (
          <div className="tie-emoji-picker">
            {TOPIC_EMOJIS.map((em) => (
              <button
                key={em}
                className={"emoji-pick" + (editEmoji === em ? " on" : "")}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => { setEditEmoji(em); setShowEmojiPicker(false); }}
              >
                {em}
              </button>
            ))}
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        className="tie-input"
        value={editName}
        onChange={(e) => setEditName(e.target.value)}
        onKeyDown={onKey}
        onBlur={handleBlur}
        placeholder="Topic name"
      />

      {id !== "__new__" && (
        <button
          className="tie-delete"
          title="Delete topic"
          onMouseDown={(e) => e.preventDefault()}
          onClick={async () => {
            if (await confirm("Delete topic and all its notes & problems?")) {
              onDeleteTopic(id); cancel();
            }
          }}
        >
          <Icon name="trash" size={13} />
        </button>
      )}
    </div>
  );

  return (
    <aside className="sidebar">
      <div className="sb-head">
        <div className="sb-brand">
          <div className="sb-brand-mark">DS</div>
          <div>
            <div className="sb-brand-name">DSA Prep</div>
            <div className="sb-brand-sub">{state.goal?.lang} · {state.goal?.role}</div>
          </div>
        </div>
      </div>
      <div className="sb-search" onClick={onPalette}>
        <Icon name="search" size={15} />
        <span>Search or jump to…</span>
        <span className="kbd">⌘K</span>
      </div>
      <div className="sb-scroll">
        <button
          className={"nav-item" + (view.type === "today" ? " active" : "")}
          onClick={() => onNav({ type: "today" })}
        >
          <Icon name="today" className="ico" /> Today
        </button>
        <button
          className={"nav-item" + (view.type === "revision" ? " active" : "")}
          onClick={() => onNav({ type: "revision" })}
        >
          <Icon name="refresh" className="ico" /> Revision
        </button>

        <div className="sb-section">
          <span className="sb-section-label">Topics</span>
          <button className="sb-add" onClick={startNew} title="New topic">
            <Icon name="plus" size={14} />
          </button>
        </div>

        {/* New topic row appears at TOP */}
        {editingId === "__new__" && renderEditRow("__new__")}

        {topics.map((t) => {
          const items = (t.documents || []).length + (t.problems || []).length;
          const isActive = (view.type === "topic" || view.type === "doc" || view.type === "problem") && view.topicId === t.id;
          if (editingId === t.id) return renderEditRow(t.id);
          return (
            <button
              key={t.id}
              className={
                "topic-item" +
                (isActive ? " active" : "") +
                (dragId === t.id ? " dragging" : "") +
                (dragOver === t.id && dragId !== t.id ? " drag-over" : "")
              }
              onClick={() => onOpenTopic(t.id)}
              onDoubleClick={() => startEdit(t)}
              draggable
              onDragStart={(e) => handleDragStart(e, t.id)}
              onDragOver={(e) => handleDragOver(e, t.id)}
              onDrop={(e) => handleDrop(e, t.id)}
              onDragEnd={handleDragEnd}
            >
              <span className="emoji">{t.emoji}</span>
              <span className="tname">{t.name}</span>
              <span className="tprog">{items || ""}</span>
              <span
                className="ti-del"
                role="button"
                title="Delete topic"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={async (e) => {
                  e.stopPropagation();
                  if (await confirm(`Delete "${t.name}" and all its notes & problems?`)) {
                    onDeleteTopic(t.id);
                  }
                }}
              >
                <Icon name="trash" size={12} />
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
