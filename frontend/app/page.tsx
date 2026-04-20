"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";

const MODELS = ["qwen-7b", "phi-3.5", "qwen-1.5b", "llama3-8b", "gemma-9b"];

// Random particle positions (stable via useMemo-equivalent at module level)
const PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${(i * 5.7 + 3) % 100}%`,
  dur: `${14 + (i * 3.1) % 14}s`,
  delay: `${-(i * 1.3) % 14}s`,
  px: `${((i * 17) % 80) - 40}px`,
  size: i % 3 === 0 ? 3 : 2,
  color: i % 4 === 0 ? "rgba(96,165,250,0.7)" : i % 4 === 1 ? "rgba(34,211,238,0.6)" : "rgba(167,139,250,0.6)",
}));

export default function HomePage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [aiEngineUrl, setAiEngineUrl] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [engineStatus, setEngineStatus] = useState<"unknown" | "connected" | "disconnected">("unknown");
  const [engineInfo, setEngineInfo] = useState("");
  const [history, setHistory] = useState<any[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem("ai_engine_url") || "";
    if (saved) setAiEngineUrl(saved);
    fetchHistory();
  }, []);

  useEffect(() => {
    if (aiEngineUrl) {
      localStorage.setItem("ai_engine_url", aiEngineUrl);
      checkEngineStatus(aiEngineUrl);
    } else {
      setEngineStatus("unknown");
    }
  }, [aiEngineUrl]);

  const checkEngineStatus = async (url: string) => {
    if (!url) return;
    setEngineStatus("unknown");
    try {
      const res = await fetch(`http://localhost:8000/api/engine-status?url=${encodeURIComponent(url)}`);
      const data = await res.json();
      if (data.connected) {
        setEngineStatus("connected");
        setEngineInfo(data.model_info || "Local LLM");
        localStorage.setItem("ai_engine_url", url);
        return true;
      } else {
        setEngineStatus("disconnected");
        setEngineInfo(data.message || "Failed to connect.");
        return false;
      }
    } catch {
      setEngineStatus("disconnected");
      setEngineInfo("Backend offline. Please start the server.");
      return false;
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/history");
      const data = await res.json();
      setHistory(data.history || []);
    } catch {}
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    setError("");
  };

  const handleSearch = async (q: string) => {
    const searchQuery = q.trim();
    if (!searchQuery) return;

    if (!aiEngineUrl) {
      setShowSettings(true);
      setError("Please configure your Kaggle/Colab AI engine URL first.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("http://localhost:8000/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: searchQuery,
          generate_video: true,   // Always generate video
          ai_engine_url: aiEngineUrl,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Search failed");
      }

      const data = await res.json();
      router.push(`/result/${data.id}`);
    } catch (err: any) {
      setError(err.message || "Something went wrong. Is the backend running?");
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSearch(query);
    }
  };

  const statusColor =
    engineStatus === "connected" ? "#34d399" :
    engineStatus === "disconnected" ? "#f87171" : "#fbbf24";
  const statusLabel =
    engineStatus === "connected" ? "AI Engine Connected" :
    engineStatus === "disconnected" ? "Engine Offline" : "Not Configured";

  return (
    <main style={{ minHeight: "100vh", position: "relative", overflow: "hidden" }}>
      {/* ── Motion Graphic Background ── */}
      <div className="bg-canvas">
        <div className="bg-mesh" />
        <div className="bg-grid" />
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
        <div className="orb orb-4" />
        <div className="particles">
          {PARTICLES.map(p => (
            <div
              key={p.id}
              className="particle"
              style={{
                left: p.left,
                bottom: 0,
                width: p.size,
                height: p.size,
                background: p.color,
                animationDuration: p.dur,
                animationDelay: p.delay,
                // @ts-ignore
                "--px": p.px,
              }}
            />
          ))}
        </div>
      </div>

      {/* ── App Layout ── */}
      <div className="app-layout">

        {/* ── Header ── */}
        <header className="app-header">
          <div className="header-brand">
            <div className="brand-icon">⚡</div>
            <span className="brand-name">Auto Refine</span>
          </div>

          <nav className="header-nav">
            <div
              className="status-pill"
              style={{
                background: `${statusColor}12`,
                border: `1px solid ${statusColor}35`,
                color: statusColor,
              }}
            >
              <div
                className="status-dot"
                style={{
                  background: statusColor,
                  boxShadow: engineStatus === "connected" ? `0 0 6px ${statusColor}` : "none",
                }}
              />
              {statusLabel}
              {engineStatus === "connected" && engineInfo && (
                <span style={{ color: "var(--text-muted)", fontWeight: 400, fontSize: 10 }}>· {engineInfo}</span>
              )}
            </div>

            <button className="btn-secondary" onClick={() => setShowSettings(!showSettings)} id="settings-btn">
              ⚙️ AI Engine
            </button>
            <button className="btn-secondary" onClick={() => router.push("/history")} id="nav-history">
              📋 History
            </button>
          </nav>
        </header>

        {/* ── Settings Panel ── */}
        {showSettings && (
          <div className="settings-panel" id="settings-panel">
            <div style={{ maxWidth: 700, margin: "0 auto" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <div>
                  <h3 style={{ fontWeight: 700, marginBottom: 4, fontSize: "1.05rem" }}>🤖 AI Engine Configuration</h3>
                  <p style={{ color: "var(--text-secondary)", fontSize: 13 }}>Paste the ngrok URL from your Kaggle notebook.</p>
                </div>
                <button
                  onClick={() => setShowSettings(false)}
                  style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: 18 }}
                >✕</button>
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                <input
                  type="text"
                  placeholder="https://xxxx.ngrok-free.app"
                  value={aiEngineUrl}
                  onChange={e => setAiEngineUrl(e.target.value)}
                  id="ai-engine-url"
                  style={{
                    flex: 1, padding: "11px 16px",
                    background: "var(--bg-secondary)", border: `1px solid ${engineStatus === "connected" ? "#34d399" : "var(--border)"}`,
                    borderRadius: "var(--radius-full)", color: "var(--text-primary)",
                    fontSize: 14, fontFamily: "monospace", outline: "none",
                    boxShadow: engineStatus === "connected" ? "0 0 0 2px rgba(52,211,153,0.15)" : "none",
                  }}
                />
                <button
                  className="btn-primary"
                  onClick={async () => {
                    const ok = await checkEngineStatus(aiEngineUrl);
                    if (ok) setTimeout(() => setShowSettings(false), 1800);
                  }}
                  id="test-connection"
                  style={{ whiteSpace: "nowrap", padding: "0 24px" }}
                >
                  {engineStatus === "unknown" ? "Verifying…" : "Connect Engine"}
                </button>
              </div>

              {engineStatus === "disconnected" && engineInfo && (
                <div style={{ color: "#fca5a5", fontSize: 13, marginTop: 10, padding: "8px 12px", background: "rgba(239,68,68,0.07)", borderRadius: "var(--radius-sm)", display: "flex", gap: 6 }}>
                  ⚠️ {engineInfo}
                </div>
              )}
              {engineStatus === "connected" && (
                <div style={{ color: "#6ee7b7", fontSize: 13, marginTop: 10, padding: "8px 12px", background: "rgba(52,211,153,0.07)", borderRadius: "var(--radius-sm)" }}>
                  ✅ Connected to {engineInfo}! Closing in 2s…
                </div>
              )}

              <div style={{ marginTop: 18, padding: 14, background: "rgba(255,255,255,0.02)", borderRadius: "var(--radius-md)", border: "1px solid var(--border)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-secondary)" }}>Compatible Models:</span>
                  <a href="https://www.kaggle.com" target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: "var(--accent-purple)", textDecoration: "none" }}>Open Kaggle ↗</a>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {MODELS.map(m => (
                    <span key={m} style={{ padding: "3px 10px", borderRadius: "var(--radius-sm)", background: m === "qwen-7b" ? "rgba(52,211,153,0.1)" : "rgba(255,255,255,0.05)", color: m === "qwen-7b" ? "#6ee7b7" : "var(--text-muted)", fontSize: 11, fontFamily: "monospace", border: `1px solid ${m === "qwen-7b" ? "rgba(52,211,153,0.2)" : "var(--border)"}` }}>{m}{m === "qwen-7b" ? " (Default)" : ""}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Hero Title ── */}
        <section className="hero">
          <div
            className="badge fade-in"
            style={{ background: "rgba(167,139,250,0.12)", color: "var(--accent-purple)", border: "1px solid rgba(167,139,250,0.25)", marginBottom: 20 }}
          >
            <div className="pulse-dot" />
            Local AI · No Cloud · Your GPU
          </div>

          <h1 className="hero-title fade-in-1">
            <span className="gradient-text">Auto Refine</span>
          </h1>

          <p className="hero-tagline fade-in-1" style={{ marginBottom: 8 }}>
            Any Topic. Complete Knowledge. Powered by Local AI.
          </p>

          <p className="hero-subtitle fade-in-2">
            Runs on your Kaggle or Colab GPU — private, fast, zero cloud.
          </p>

          {/* ── Engine Banner ── */}
          {engineStatus !== "connected" && (
            <div className="engine-banner fade-in-2" style={{ width: "100%", maxWidth: 740 }}>
              <span style={{ fontSize: 22 }}>🔌</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, color: "#fcd34d", fontSize: 13 }}>AI Engine Not Connected</div>
                <div style={{ color: "var(--text-muted)", fontSize: 12, marginTop: 2 }}>
                  Run <strong>kaggle_unified_engine.ipynb</strong> on Kaggle with GPU, then paste the ngrok URL above.
                </div>
              </div>
              <button
                className="btn-secondary"
                onClick={() => { setShowSettings(true); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                style={{ fontSize: 12, whiteSpace: "nowrap" }}
                id="open-settings"
              >Configure →</button>
            </div>
          )}

          {/* ── Search Box ── */}
          <div className="chatbox-row fade-in-3">
            <div className="chatbox-main">
              <div className="search-wrap">
                <div className={`search-box${engineStatus === "connected" ? " connected" : ""}`}>
                  <input
                    ref={inputRef}
                    id="main-search"
                    type="text"
                    className="search-input"
                    placeholder={loading ? "Generating knowledge…" : "Ask anything — AI will generate complete knowledge…"}
                    value={query}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    disabled={loading}
                    autoComplete="off"
                  />
                  <button
                    id="search-btn"
                    className="btn-primary"
                    onClick={() => handleSearch(query)}
                    disabled={loading || !query.trim()}
                  >
                    {loading ? <div className="spinner" /> : "⚡"}
                    {loading ? "Generating…" : "Refine"}
                  </button>
                </div>

                {error && <div className="error-box">⚠️ {error}</div>}

                <div style={{ marginTop: 10, fontSize: 12, color: "var(--text-muted)", textAlign: "center" }}>
                  🎬 Video will be generated automatically with your content
                </div>
              </div>
            </div>

          </div>
        </section>

        <footer className="app-footer" style={{ display: 'flex', justifyContent: 'space-between', padding: '20px 40px', background: 'rgba(5,7,15,0.6)', backdropFilter: 'blur(20px)' }}>
          <span>Prepared by G Jeberson Joseph</span>
          <span>Python for Data Science Project</span>
        </footer>
      </div>
    </main>
  );
}
