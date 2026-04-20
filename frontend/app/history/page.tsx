"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function HistoryPage() {
  const router = useRouter();
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("http://localhost:8000/api/history")
      .then((r) => r.json())
      .then((d) => { setHistory(d.history || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const CATEGORY_COLORS: Record<string, string> = {
    travel: "#6366f1", science: "#10b981", history: "#f59e0b",
    technology: "#3b82f6", health: "#ef4444", finance: "#8b5cf6",
    education: "#06b6d4", general: "#64748b"
  };

  return (
    <main style={{ minHeight: "100vh", position: "relative" }}>
      <div className="bg-animated">
        <div className="bg-orb bg-orb-1" /><div className="bg-orb bg-orb-2" />
      </div>
      <div style={{ position: "relative", zIndex: 1, maxWidth: 800, margin: "0 auto", padding: "32px 20px" }}>
        <button className="btn-secondary" onClick={() => router.push("/")} id="back-home" style={{ marginBottom: 24, fontSize: 13 }}>
          ← Back to Search
        </button>

        <h1 style={{ fontWeight: 900, fontSize: "1.8rem", marginBottom: 8 }}>
          📋 Search History
        </h1>
        <p style={{ color: "var(--text-muted)", marginBottom: 32 }}>
          {history.length} searches saved locally
        </p>

        {loading && (
          <div style={{ textAlign: "center", padding: 60 }}>
            <div className="spinner" style={{ margin: "0 auto" }} />
          </div>
        )}

        {!loading && history.length === 0 && (
          <div className="glass-card" style={{ padding: 60, textAlign: "center" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🔍</div>
            <h2 style={{ fontWeight: 700, marginBottom: 8 }}>No searches yet</h2>
            <p style={{ color: "var(--text-muted)", marginBottom: 20 }}>Your search history will appear here</p>
            <button className="btn-primary" onClick={() => router.push("/")} id="start-searching">Start Searching</button>
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {history.map((item, i) => {
            const color = CATEGORY_COLORS[item.category] || "#64748b";
            return (
              <button
                key={item.id}
                id={`history-item-${i}`}
                className="glass-card"
                onClick={() => router.push(`/result/${item.id}`)}
                style={{
                  display: "flex", alignItems: "center", gap: 16,
                  padding: "16px 20px", cursor: "pointer",
                  background: "var(--bg-glass)", textAlign: "left",
                  width: "100%", border: "1px solid var(--border)",
                  transition: "all 0.2s ease"
                }}
              >
                <div style={{
                  width: 44, height: 44, borderRadius: "var(--radius-md)",
                  background: `${color}20`, border: `1px solid ${color}30`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 22, flexShrink: 0
                }}>
                  {item.category_icon}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, color: "var(--text-primary)", marginBottom: 4 }}>{item.query}</div>
                  <div style={{ color: "var(--text-muted)", fontSize: 13 }}>{item.title}</div>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{
                    fontSize: 11, padding: "3px 10px", borderRadius: "var(--radius-full)",
                    background: `${color}15`, color: color, fontWeight: 600, marginBottom: 4
                  }}>
                    {item.category}
                  </div>
                  <div style={{ color: "var(--text-muted)", fontSize: 11 }}>
                    {new Date(item.created_at).toLocaleDateString()}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}
