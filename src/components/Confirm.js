"use client";
import React, { useState, useEffect } from "react";

let _setDialog = null;

export function confirm(message, opts = {}) {
  return new Promise((resolve) => {
    _setDialog?.({
      message,
      confirmText: opts.confirmText || "Delete",
      variant: opts.variant || "danger",
      resolve,
    });
  });
}

export function ConfirmHost() {
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    _setDialog = setDialog;
    return () => { _setDialog = null; };
  }, []);

  if (!dialog) return null;

  const handle = (val) => {
    dialog.resolve(val);
    setDialog(null);
  };

  return (
    <div className="confirm-overlay" onClick={() => handle(false)}>
      <div className="confirm-box" onClick={(e) => e.stopPropagation()}>
        <div className="confirm-msg">{dialog.message}</div>
        <div className="confirm-btns">
          <button className="btn btn-sm" onClick={() => handle(false)}>Cancel</button>
          <button
            className={"btn btn-sm" + (dialog.variant === "danger" ? " btn-delete" : "")}
            onClick={() => handle(true)}
          >
            {dialog.confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
