import React, { useState, useEffect } from "react";

let _toastFn = null;

export function toast(msg) {
  if (_toastFn) {
    _toastFn(msg);
  } else {
    console.log("Toast:", msg);
  }
}

export function ToastHost() {
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    _toastFn = (m) => {
      setMsg(m);
      clearTimeout(window.__tt);
      window.__tt = setTimeout(() => setMsg(null), 2000);
    };
    return () => {
      _toastFn = null;
    };
  }, []);

  if (!msg) return null;
  return <div className="toast">{msg}</div>;
}
