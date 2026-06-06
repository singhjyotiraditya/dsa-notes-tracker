import React, { useState, useEffect, useRef, useCallback } from "react";
import Icon from "./Icon";
import { relDay } from "../lib/store";
import { confirm } from "./Confirm";

function useAutosave(onChange) {
  const [saved, setSaved] = useState(true);
  const t = useRef(null);
  const commit = useCallback(
    (patch) => {
      setSaved(false);
      clearTimeout(t.current);
      t.current = setTimeout(() => setSaved(true), 500);
      onChange(patch);
    },
    [onChange]
  );
  return [saved, commit];
}

// -------------------------------------------------------
// Unified rich contenteditable area
// - Ctrl+V / drag-drop images → embedded inline
// - Click image → delete button appears
// - codeToolbar=true: fixed toolbar with "Code block" btn
//   + floating selection toolbar with "Code" (inline) btn
// -------------------------------------------------------
function RichArea({ value, onChange, placeholder, codeToolbar = false }) {
  const wrapRef = useRef(null);
  const ref = useRef(null);
  const leaveTimer = useRef(null);

  const [floatToolbar, setFloatToolbar] = useState(null); // selection toolbar pos
  const [selInCode, setSelInCode] = useState(false);
  const [selectedImg, setSelectedImg] = useState(null); // { el, top, left, width }

  useEffect(() => {
    if (ref.current) ref.current.innerHTML = value || "";
  }, []);

  const emit = () => onChange(ref.current.innerHTML);

  // ── Image helpers ──────────────────────────────────────
  const insertImageSrc = useCallback((src) => {
    const img = document.createElement("img");
    img.src = src;
    img.className = "rich-img";
    const sel = window.getSelection();
    if (sel && sel.rangeCount) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      range.insertNode(img);
      const r2 = document.createRange();
      r2.setStartAfter(img);
      r2.collapse(true);
      sel.removeAllRanges();
      sel.addRange(r2);
    } else {
      ref.current.appendChild(img);
    }
    emit();
  }, []);

  const readFile = (file) => {
    if (!file?.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => insertImageSrc(e.target.result);
    reader.readAsDataURL(file);
  };

  const handlePaste = (e) => {
    const imgItem = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith("image/"));
    if (imgItem) { e.preventDefault(); readFile(imgItem.getAsFile()); return; }
    const text = e.clipboardData?.getData("text/plain");
    if (text) { e.preventDefault(); document.execCommand("insertText", false, text); emit(); }
  };

  const handleDragOver = (e) => {
    if ([...e.dataTransfer.types].includes("Files")) {
      e.preventDefault(); e.dataTransfer.dropEffect = "copy";
    }
  };
  const handleDrop = (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (!file?.type.startsWith("image/")) return;
    e.preventDefault(); readFile(file);
  };

  // Click to select image → show delete
  const handleClick = (e) => {
    if (e.target.tagName === "IMG" && wrapRef.current) {
      const ir = e.target.getBoundingClientRect();
      const wr = wrapRef.current.getBoundingClientRect();
      setSelectedImg({ el: e.target, top: ir.top - wr.top, left: ir.left - wr.left, width: ir.width });
    } else if (!e.target.classList.contains("rich-img-del-btn")) {
      setSelectedImg(null);
    }
  };

  const deleteSelectedImg = (e) => {
    e.preventDefault();
    selectedImg?.el.remove();
    emit();
    setSelectedImg(null);
  };

  // ── Inline code block insertion ─────────────────────────
  const insertCodeBlock = () => {
    ref.current.focus();
    const sel = window.getSelection();
    const pre = document.createElement("pre");
    pre.className = "rich-pre";
    pre.setAttribute("data-lang", "java");
    const br = document.createElement("br");
    pre.appendChild(br);
    if (sel && sel.rangeCount) {
      const range = sel.getRangeAt(0);
      range.collapse(false);
      range.insertNode(pre);
      const r2 = document.createRange();
      r2.setStartBefore(br);
      r2.collapse(true);
      sel.removeAllRanges();
      sel.addRange(r2);
    } else {
      ref.current.appendChild(pre);
    }
    emit();
  };

  // ── Selection toolbar (inline code mark) ──────────────────
  const checkSelection = () => {
    if (!codeToolbar) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !ref.current?.contains(sel.anchorNode)) {
      setFloatToolbar(null); return;
    }
    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const wr = ref.current.getBoundingClientRect();
    setFloatToolbar({ top: rect.top - wr.top - 44, left: rect.left + rect.width / 2 - wr.left });
    const node = sel.anchorNode;
    setSelInCode(!!(node?.nodeType === 3 ? node.parentElement?.closest("code") : node?.closest?.("code")));
  };

  const applyInlineCode = (e) => {
    e.preventDefault();
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    const text = range.toString();
    if (!text) return;
    if (selInCode) {
      // unwrap
      const node = sel.anchorNode;
      const codeEl = node?.nodeType === 3 ? node.parentElement?.closest("code") : node?.closest?.("code");
      if (codeEl) { codeEl.replaceWith(document.createTextNode(codeEl.textContent)); emit(); }
    } else {
      const code = document.createElement("code");
      code.textContent = text;
      range.deleteContents();
      range.insertNode(code);
      const r2 = document.createRange();
      r2.setStartAfter(code); r2.collapse(true);
      sel.removeAllRanges(); sel.addRange(r2);
      emit();
    }
    setFloatToolbar(null);
  };

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      {/* Fixed toolbar — only for problem notes */}
      {codeToolbar && (
        <div className="rich-fixed-toolbar">
          <button
            className="rtb-btn"
            onMouseDown={(e) => { e.preventDefault(); insertCodeBlock(); }}
            title="Insert code block (Java)"
          >
            <Icon name="code" size={13} /> Code block
          </button>
        </div>
      )}

      {/* Floating selection toolbar */}
      {codeToolbar && floatToolbar && (
        <div className="rich-toolbar" style={{ top: floatToolbar.top, left: floatToolbar.left }}>
          <button onMouseDown={applyInlineCode}>
            <Icon name="code" size={12} /> {selInCode ? "Remove" : "Inline code"}
          </button>
        </div>
      )}

      {/* Image delete button */}
      {selectedImg && (
        <button
          className="rich-img-del-btn"
          style={{ top: selectedImg.top + 6, left: selectedImg.left + selectedImg.width - 30 }}
          onMouseDown={deleteSelectedImg}
          title="Delete image"
        >
          ×
        </button>
      )}

      <div
        ref={ref}
        className="write-area paper rich-area"
        contentEditable
        suppressContentEditableWarning
        onInput={emit}
        onPaste={handlePaste}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={handleClick}
        onMouseUp={checkSelection}
        onKeyUp={checkSelection}
        onBlur={() => setFloatToolbar(null)}
        data-placeholder={placeholder}
      />
    </div>
  );
}

// Plain auto-growing textarea (code solution block only)
function GrowArea({ value, onChange, className, placeholder, style }) {
  const ref = useRef(null);
  const resize = () => {
    const el = ref.current;
    if (el) { el.style.height = "auto"; el.style.height = el.scrollHeight + "px"; }
  };
  useEffect(() => { resize(); }, [value]);
  return (
    <textarea
      ref={ref}
      className={className}
      placeholder={placeholder}
      style={style}
      value={value}
      spellCheck={false}
      onChange={(e) => { onChange(e.target.value); resize(); }}
      onKeyDown={(e) => {
        if (e.key === "Tab") {
          e.preventDefault();
          const el = e.target, s = el.selectionStart, en = el.selectionEnd;
          onChange(el.value.slice(0, s) + "  " + el.value.slice(en));
          requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = s + 2; });
        }
      }}
    />
  );
}

function EditorChrome({ topic, title, saved, onBack, onDelete, kind, children }) {
  return (
    <div className="write-wrap fade-in">
      <div className="topbar">
        <div className="crumb">
          <button className="crumb-link" onClick={onBack}>{topic.emoji} {topic.name}</button>
          <span className="sep"><Icon name="chevron" size={13} /></span>
          <span>{title || (kind === "problem" ? "Untitled problem" : "Untitled note")}</span>
        </div>
        <div className="topbar-actions">
          <span className="save-ind">
            {saved ? <><Icon name="check" size={13} /> Saved</> : <><Icon name="refresh" size={13} className="spin" /> Saving…</>}
          </span>
          <button className="btn-icon btn-danger" title="Delete" onClick={async () => { if (await confirm("Delete this " + kind + "?")) onDelete(); }}>
            <Icon name="trash" />
          </button>
        </div>
      </div>
      <div className="main-inner">{children}</div>
    </div>
  );
}

// ---------- NOTE ----------
export function NoteEditor({ doc, topic, onChange, onBack, onDelete }) {
  const [saved, commit] = useAutosave(onChange);
  const [title, setTitle] = useState(doc.title);
  useEffect(() => { setTitle(doc.title); }, [doc.id]);
  const titleRef = useRef(null);
  useEffect(() => { if (!doc.title && titleRef.current) titleRef.current.focus(); }, [doc.id]);

  return (
    <EditorChrome topic={topic} title={title} saved={saved} onBack={onBack} onDelete={onDelete} kind="note">
      <input
        ref={titleRef}
        className="write-title"
        value={title}
        placeholder="Note title…"
        onChange={(e) => { setTitle(e.target.value); commit({ title: e.target.value }); }}
      />
      <div className="write-meta"><span>Edited {relDay(doc.updatedAt || doc.createdAt)}</span></div>
      <RichArea
        key={doc.id}
        value={doc.content}
        placeholder="Start writing — ⌘V to paste screenshots, drag images in…"
        onChange={(v) => commit({ content: v })}
      />
    </EditorChrome>
  );
}

// ---------- PROBLEM ----------
export function ProblemEditor({ problem, topic, onChange, onBack, onDelete }) {
  const [saved, commit] = useAutosave(onChange);
  const [f, setF] = useState(problem);
  useEffect(() => { setF(problem); }, [problem.id]);
  const titleRef = useRef(null);
  useEffect(() => { if (!problem.title && titleRef.current) titleRef.current.focus(); }, [problem.id]);
  const set = (k, v) => { setF((s) => ({ ...s, [k]: v })); commit({ [k]: v }); };

  return (
    <EditorChrome topic={topic} title={f.title} saved={saved} onBack={onBack} onDelete={onDelete} kind="problem">
      <input
        ref={titleRef}
        className="write-title"
        value={f.title}
        placeholder="Problem name…"
        onChange={(e) => set("title", e.target.value)}
      />
      <div className="write-meta">
        <span>Logged {relDay(f.createdAt)}</span>
        {f.link && (
          <a href={f.link} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <Icon name="ext" size={12} /> Open problem
          </a>
        )}
      </div>

      <div className="link-inline">
        <Icon name="link" size={15} className="li-ico" />
        <input value={f.link} placeholder="Paste the LeetCode link (optional)" onChange={(e) => set("link", e.target.value)} />
      </div>

      {/* Notes: rich area with code block toolbar + inline code + image paste */}
      <RichArea
        key={problem.id}
        value={f.notes}
        placeholder="Comments, approach, key insight… ⌘V screenshots • toolbar → Code block • select text → Inline code"
        codeToolbar
        onChange={(v) => set("notes", v)}
      />

      <div className="write-label"><Icon name="code" size={13} /> Solution code</div>
      <GrowArea
        className="code-area"
        value={f.code}
        placeholder="// paste your solution here"
        onChange={(v) => set("code", v)}
        style={{ minHeight: 160 }}
      />
    </EditorChrome>
  );
}
