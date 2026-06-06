"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Icon from "@/components/Icon";
import Sidebar from "@/components/Sidebar";
import { ToastHost, toast } from "@/components/Toast";
import { ConfirmHost } from "@/components/Confirm";
import { CommandPalette } from "@/components/Palette";
import { NoteEditor, ProblemEditor } from "@/components/Editors";
import TopicView from "@/components/TopicView";
import { RevisionView, TodayView } from "@/components/Views";
import {
  seedState,
  loadLocalState,
  saveLocalState,
  mkTopic,
  mkNote,
  mkProb,
  now,
} from "@/lib/store";

export default function Home() {
  const [state, setState] = useState(null);
  const [view, setView] = useState({ type: "today" });
  const [palette, setPalette] = useState(false);
  const [syncStatus, setSyncStatus] = useState("loading");
  const mainRef = useRef(null);
  const saveTimeoutRef = useRef(null);

  useEffect(() => {
    async function init() {
      let local = loadLocalState();
      try {
        const res = await fetch("/api/state");
        const data = await res.json();

        if (data.error === "DATABASE_NOT_CONFIGURED") {
          setSyncStatus("offline");
          if (!local || !local.schemaVersion || local.schemaVersion < 2) {
            local = seedState(); saveLocalState(local);
          }
          setState(local);
        } else if (res.ok) {
          setSyncStatus("synced");
          if (data.state) {
            // Reset old seed data (schemaVersion < 2)
            const isOldSeed = !data.state.schemaVersion || data.state.schemaVersion < 2;
            const resolved = isOldSeed ? seedState() : data.state;
            setState(resolved);
            saveLocalState(resolved);
            if (isOldSeed) {
              await fetch("/api/state", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ state: resolved }),
              });
            }
          } else {
            if (!local) local = seedState();
            setState(local);
            saveLocalState(local);
            await fetch("/api/state", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ state: local }),
            });
          }
        } else {
          setSyncStatus("error");
          if (!local) { local = seedState(); saveLocalState(local); }
          setState(local);
        }
      } catch (err) {
        console.error("Database connection error:", err);
        setSyncStatus("error");
        if (!local) { local = seedState(); saveLocalState(local); }
        setState(local);
      }
    }
    init();
  }, []);

  const syncToCloud = useCallback((newState) => {
    if (syncStatus === "offline") return;
    setSyncStatus("syncing");
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await fetch("/api/state", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ state: newState }),
        });
        const data = await res.json();
        if (data.error === "DATABASE_NOT_CONFIGURED") setSyncStatus("offline");
        else if (res.ok) setSyncStatus("synced");
        else setSyncStatus("error");
      } catch {
        setSyncStatus("error");
      }
    }, 1500);
  }, [syncStatus]);

  const updateState = useCallback((updaterFn) => {
    setState((curr) => {
      if (!curr) return null;
      const next = updaterFn(curr);
      saveLocalState(next);
      syncToCloud(next);
      return next;
    });
  }, [syncToCloud]);

  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }, [view.type, view.topicId, view.docId, view.problemId]);

  useEffect(() => {
    const h = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const updateTopic = useCallback((topicId, fn) => {
    updateState((s) => ({
      ...s,
      topics: s.topics.map((t) => (t.id === topicId ? fn({ ...t }) : t)),
    }));
  }, [updateState]);

  // Navigation
  const nav = (v) => setView(v);
  const openTopic = (topicId, tab = "documents") => setView({ type: "topic", topicId, tab });
  const openDoc = (topicId, docId) => setView({ type: "doc", topicId, docId });
  const openProblem = (topicId, problemId) => setView({ type: "problem", topicId, problemId });

  // Topics — inline CRUD
  const addTopicInline = useCallback(({ name, emoji }) => {
    const t = mkTopic({ name, emoji, order: 0 });
    updateState((s) => ({
      ...s,
      topics: [t, ...s.topics.map((x, i) => ({ ...x, order: i + 1 }))],
    }));
    openTopic(t.id);
    fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "emoji", data: { topicName: name } }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.emoji) {
          updateState((s) => ({
            ...s,
            topics: s.topics.map((x) => x.id === t.id ? { ...x, emoji: d.emoji } : x),
          }));
        }
      })
      .catch(() => {});
  }, [updateState]);

  const renameTopicInline = useCallback((id, name, emoji) => {
    updateTopic(id, (t) => ({ ...t, name, emoji }));
  }, [updateTopic]);

  const deleteTopic = useCallback((topicId) => {
    updateState((s) => ({ ...s, topics: s.topics.filter((t) => t.id !== topicId) }));
    nav({ type: "today" });
  }, [updateState]);

  const reorderTopics = useCallback((fromId, toId) => {
    updateState((s) => {
      const topics = [...s.topics];
      const fromIdx = topics.findIndex((t) => t.id === fromId);
      const toIdx = topics.findIndex((t) => t.id === toId);
      if (fromIdx === -1 || toIdx === -1) return s;
      const [moved] = topics.splice(fromIdx, 1);
      topics.splice(toIdx, 0, moved);
      return { ...s, topics: topics.map((t, i) => ({ ...t, order: i })) };
    });
  }, [updateState]);

  // Notes
  const addDocInTopic = (topicId) => {
    const doc = mkNote({ title: "" });
    updateTopic(topicId, (t) => ({ ...t, documents: [...(t.documents || []), doc] }));
    openDoc(topicId, doc.id);
  };
  const patchDoc = (topicId, docId, patch) => {
    updateTopic(topicId, (t) => ({
      ...t,
      documents: t.documents.map((d) => d.id === docId ? { ...d, ...patch, updatedAt: now() } : d),
    }));
  };
  const deleteDoc = (topicId, docId) => {
    updateTopic(topicId, (t) => ({ ...t, documents: t.documents.filter((d) => d.id !== docId) }));
    openTopic(topicId, "documents");
  };

  // Problems
  const addProblemInTopic = (topicId) => {
    const p = mkProb({ title: "" });
    updateTopic(topicId, (t) => ({ ...t, problems: [...(t.problems || []), p] }));
    openProblem(topicId, p.id);
  };
  const patchProblem = (topicId, pid, patch) => {
    updateTopic(topicId, (t) => ({
      ...t,
      problems: t.problems.map((p) => p.id === pid ? { ...p, ...patch, updatedAt: now() } : p),
    }));
  };
  const deleteProblem = (topicId, pid) => {
    updateTopic(topicId, (t) => ({ ...t, problems: t.problems.filter((p) => p.id !== pid) }));
    openTopic(topicId, "problems");
  };

  const reviewItem = (kind, topicId, id) => {
    updateTopic(topicId, (t) => {
      if (kind === "note")
        return { ...t, documents: t.documents.map((d) => d.id === id ? { ...d, reviewLog: [...(d.reviewLog || []), now()] } : d) };
      return { ...t, problems: t.problems.map((p) => p.id === id ? { ...p, reviewLog: [...(p.reviewLog || []), now()] } : p) };
    });
  };

  const setTopicSummary = useCallback((topicId, summary) => {
    updateTopic(topicId, (t) => ({ ...t, summary }));
  }, [updateTopic]);

  const topicHandlers = (topicId) => ({
    openDoc: (docId) => openDoc(topicId, docId),
    openProblem: (pid) => openProblem(topicId, pid),
    addDocument: () => addDocInTopic(topicId),
    addProblem: () => addProblemInTopic(topicId),
    setSummary: (summary) => setTopicSummary(topicId, summary),
  });

  const actions = { nav, openTopic, openDoc, openProblem, addDocInTopic, addProblemInTopic, reviewItem };

  if (!state) {
    return (
      <div style={{ height: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#ffffff", fontFamily: "var(--font)", gap: 15 }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: "oklch(0.53 0.17 287)", color: "#ffffff", display: "grid", placeItems: "center", fontWeight: 800, fontSize: 20, boxShadow: "0 4px 14px rgba(91, 87, 209, 0.2)", animation: "pulse 1.8s infinite ease-in-out" }}>
          DS
        </div>
        <div style={{ fontSize: 13, color: "var(--text-3)", fontWeight: 500 }}>Initializing…</div>
        <style>{`@keyframes pulse { 0%{transform:scale(0.95);opacity:0.8} 50%{transform:scale(1.05);opacity:1} 100%{transform:scale(0.95);opacity:0.8} }`}</style>
      </div>
    );
  }

  const curTopic = view.topicId ? state.topics.find((t) => t.id === view.topicId) : null;
  const curDoc = view.type === "doc" && curTopic ? (curTopic.documents || []).find((d) => d.id === view.docId) : null;
  const curProb = view.type === "problem" && curTopic ? (curTopic.problems || []).find((p) => p.id === view.problemId) : null;

  let body;
  if (view.type === "doc" && curDoc) {
    body = (
      <NoteEditor
        doc={curDoc}
        topic={curTopic}
        onChange={(patch) => patchDoc(curTopic.id, curDoc.id, patch)}
        onBack={() => openTopic(curTopic.id, "documents")}
        onDelete={() => deleteDoc(curTopic.id, curDoc.id)}
      />
    );
  } else if (view.type === "problem" && curProb) {
    body = (
      <ProblemEditor
        problem={curProb}
        topic={curTopic}
        onChange={(patch) => patchProblem(curTopic.id, curProb.id, patch)}
        onBack={() => openTopic(curTopic.id, "problems")}
        onDelete={() => deleteProblem(curTopic.id, curProb.id)}
      />
    );
  } else if (view.type === "topic" && curTopic) {
    body = (
      <TopicView
        topic={curTopic}
        tab={view.tab || "documents"}
        actions={actions}
        h={topicHandlers(curTopic.id)}
      />
    );
  } else if (view.type === "revision") {
    body = <RevisionView state={state} actions={actions} />;
  } else {
    body = (
      <>
        <div className="topbar">
          <div className="crumb"><span>Today</span></div>
          <div className="topbar-actions">
            <button className="btn btn-sm" onClick={() => setPalette(true)}>
              <Icon name="search" size={14} /> Search <span className="kbd">⌘K</span>
            </button>
          </div>
        </div>
        <TodayView state={state} actions={actions} />
      </>
    );
  }

  const renderSyncIndicator = () => {
    switch (syncStatus) {
      case "syncing": return <div className="sync-pill syncing" title="Syncing…"><Icon name="refresh" size={11} className="spin" /> Syncing</div>;
      case "synced": return <div className="sync-pill synced" title="Saved to cloud"><Icon name="check" size={11} /> Cloud Synced</div>;
      case "offline": return <div className="sync-pill offline" title="Set MONGODB_URI to sync"><Icon name="clock" size={11} /> Local Only</div>;
      case "error": return <div className="sync-pill error" title="Sync failed — saved locally"><Icon name="x" size={11} /> Sync Error</div>;
      default: return null;
    }
  };

  return (
    <div className="app">
      <Sidebar
        state={state}
        view={view}
        onNav={nav}
        onOpenTopic={(id) => openTopic(id)}
        onAddTopic={addTopicInline}
        onRenameTopic={renameTopicInline}
        onDeleteTopic={deleteTopic}
        onReorderTopics={reorderTopics}
        onPalette={() => setPalette(true)}
      />
      <main className="main" ref={mainRef}>
        {body}
        {renderSyncIndicator()}
      </main>

      {palette && (
        <CommandPalette
          state={state}
          currentTopicId={view.topicId}
          onClose={() => setPalette(false)}
          actions={actions}
        />
      )}
      <ToastHost />
      <ConfirmHost />

      <style jsx global>{`
        .sync-pill { position:fixed; bottom:16px; right:16px; display:flex; align-items:center; gap:6px; padding:6px 12px; border-radius:99px; font-size:11.5px; font-weight:600; box-shadow:0 2px 8px rgba(0,0,0,.08); z-index:99; transition:all .2s ease; border:1px solid; user-select:none; }
        .sync-pill.syncing { background:var(--med-bg); color:var(--med); border-color:rgba(181,121,26,.15); }
        .sync-pill.synced  { background:var(--easy-bg); color:var(--easy); border-color:rgba(47,143,99,.15); }
        .sync-pill.offline { background:var(--todo-bg); color:var(--text-2); border-color:var(--border); }
        .sync-pill.error   { background:var(--hard-bg); color:var(--hard); border-color:rgba(200,68,58,.15); }
        .topic-progress-row { background:transparent; border:none; outline:none; cursor:pointer; }
      `}</style>
    </div>
  );
}
