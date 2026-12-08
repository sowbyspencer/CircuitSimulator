import React, { useEffect } from "react";

const CATEGORY_COLORS = {
  Added: { bg: "#064e3b", border: "#10b981", text: "#6ee7b7" },
  Improved: { bg: "#1e3a8a", border: "#3b82f6", text: "#93c5fd" },
  Fixed: { bg: "#78350f", border: "#f59e0b", text: "#fcd34d" },
};

export function VersionHistoryModal({ isOpen, onClose, entries, buildTimestamp }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="version-history-title"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        background: "rgba(2, 6, 23, 0.75)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        style={{
          background: "#1e293b",
          color: "#f8fafc",
          border: "1px solid #475569",
          borderRadius: "10px",
          width: "100%",
          maxWidth: "580px",
          maxHeight: "82vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 20px 40px rgba(0, 0, 0, 0.55)",
        }}
      >
        <div
          style={{
            padding: "14px 18px",
            borderBottom: "1px solid #334155",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <h2 id="version-history-title" style={{ margin: 0, fontSize: "16px" }}>
              Release History
            </h2>
            {buildTimestamp && <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "2px" }}>Active build updated {buildTimestamp}</div>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close version history"
            style={{
              background: "transparent",
              border: "1px solid #475569",
              borderRadius: "6px",
              color: "#cbd5e1",
              cursor: "pointer",
              fontSize: "16px",
              lineHeight: 1,
              padding: "4px 9px",
            }}
          >
            ×
          </button>
        </div>

        <div style={{ padding: "16px 18px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "14px" }}>
          {entries.map((entry) => (
            <section
              key={entry.displayVersion}
              style={{
                background: "#0f172a",
                border: entry.isCurrent ? "1px solid #3b82f6" : "1px solid #334155",
                borderRadius: "8px",
                padding: "12px 14px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <strong style={{ fontSize: "15px", color: "#f8fafc" }}>{entry.displayVersion}</strong>
                {entry.isCurrent && (
                  <span
                    style={{
                      background: "#1d4ed8",
                      color: "#dbeafe",
                      border: "1px solid #60a5fa",
                      borderRadius: "999px",
                      padding: "1px 8px",
                      fontSize: "11px",
                      fontWeight: "bold",
                    }}
                  >
                    Current
                  </span>
                )}
                <span style={{ marginLeft: "auto", fontSize: "12px", color: "#94a3b8" }}>{entry.date}</span>
              </div>

              {entry.title && <div style={{ fontSize: "13px", fontWeight: 600, color: "#cbd5e1", marginTop: "4px" }}>{entry.title}</div>}

              <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "8px" }}>
                {Object.entries(entry.highlights).map(([category, items]) => {
                  const palette = CATEGORY_COLORS[category] || CATEGORY_COLORS.Added;
                  return (
                    <div key={category}>
                      <span
                        style={{
                          display: "inline-block",
                          background: palette.bg,
                          color: palette.text,
                          border: `1px solid ${palette.border}`,
                          borderRadius: "4px",
                          padding: "1px 6px",
                          fontSize: "11px",
                          fontWeight: "bold",
                          marginBottom: "4px",
                        }}
                      >
                        {category}
                      </span>
                      <ul style={{ margin: "2px 0 0 18px", padding: 0, fontSize: "13px", color: "#cbd5e1", lineHeight: 1.45 }}>
                        {items.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
