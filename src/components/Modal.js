import React, { useEffect } from "react";
import Icon from "./Icon";

export default function Modal({ title, onClose, children, footer, size }) {
  useEffect(() => {
    const h = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  return (
    <div
      className="scrim"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={"modal " + (size === "lg" ? "lg" : "")}>
        <div className="modal-head">
          <div style={{ display: "flex", alignItems: "center" }}>
            <div className="modal-title">{title}</div>
            <button
              className="btn-icon"
              style={{ marginLeft: "auto" }}
              onClick={onClose}
            >
              <Icon name="x" />
            </button>
          </div>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}
