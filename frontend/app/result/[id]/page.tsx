"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import VideoPlayer from "@/components/VideoPlayer";
import QuizInline from "@/components/QuizInline";

const ChartViewer = dynamic(() => import("@/components/ChartViewer"), { ssr: false });

// Random particle positions
const PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${(i * 5.7 + 3) % 100}%`,
  dur: `${14 + (i * 3.1) % 14}s`,
  delay: `${-(i * 1.3) % 14}s`,
  px: `${((i * 17) % 80) - 40}px`,
  size: i % 3 === 0 ? 3 : 2,
  color: i % 4 === 0 ? "rgba(96,165,250,0.7)" : i % 4 === 1 ? "rgba(34,211,238,0.6)" : "rgba(167,139,250,0.6)",
}));

const SECTIONS = [
  { id: "overview", label: "Overview", icon: "📋" },
  { id: "key-points", label: "Key Points", icon: "⚡" },
  { id: "chart", label: "Process Map", icon: "📊" },
  { id: "video", label: "AI Video", icon: "🎬" },
  { id: "content", label: "Deep Dive", icon: "📄" },
  { id: "learning", label: "Roadmap", icon: "🎯" },
  { id: "quiz", label: "Knowledge Check", icon: "🧠" },
];

const PROCESSING_STEPS = [
  { label: "Analyzing your query…", icon: "🔍", duration: 3 },
  { label: "Enhancing prompt with AI…", icon: "✨", duration: 5 },
  { label: "Generating expert content…", icon: "🧠", duration: 25 },
  { label: "Building key insights…", icon: "⚡", duration: 8 },
  { label: "Creating process map…", icon: "📊", duration: 6 },
  { label: "Generating AI video…", icon: "🎬", duration: 40 },
  { label: "Assembling knowledge base…", icon: "📦", duration: 8 },
  { label: "Finalizing results…", icon: "✅", duration: 5 },
];

export default function ResultPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.id as string;

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [allReady, setAllReady] = useState(false);
  const [error, setError] = useState("");
  const [activeSection, setActiveSection] = useState("overview");
  const [aiEngineUrl, setAiEngineUrl] = useState("");
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [processingStep, setProcessingStep] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(Date.now());

  const sectionRefs = useRef<{ [key: string]: HTMLElement | null }>({});

  useEffect(() => {
    startTimeRef.current = Date.now();
    fetchSession();
    const saved = localStorage.getItem("ai_engine_url") || "";
    setAiEngineUrl(saved);

    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };
    window.addEventListener("scroll", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [sessionId]);

  // Elapsed time counter
  useEffect(() => {
    if (allReady) return;
    const timer = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [allReady]);

  // Animate processing steps
  useEffect(() => {
    if (allReady) return;
    const totalDuration = PROCESSING_STEPS.reduce((a, s) => a + s.duration, 0);
    let elapsed = 0;
    let stepIdx = 0;

    const timer = setInterval(() => {
      elapsed += 1;
      let cumulative = 0;
      for (let i = 0; i < PROCESSING_STEPS.length; i++) {
        cumulative += PROCESSING_STEPS[i].duration;
        if (elapsed < cumulative) {
          stepIdx = i;
          break;
        }
        if (i === PROCESSING_STEPS.length - 1) stepIdx = i;
      }
      setProcessingStep(stepIdx);
    }, 1000);

    return () => clearInterval(timer);
  }, [allReady]);

  // Poll for video readiness
  useEffect(() => {
    if (!data) return;
    if (data.video_status === "ready" || data.video_status === "failed" || data.video_status === "none") {
      setAllReady(true);
      return;
    }

    // Poll every 4 seconds for video status
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`http://localhost:8000/api/video-status/${sessionId}`);
        const status = await res.json();
        if (status.status === "ready" || status.status === "failed") {
          setData((prev: any) => ({
            ...prev,
            video_status: status.status,
            video_url: status.video_url || prev.video_url,
          }));
          setAllReady(true);
          if (pollRef.current) clearInterval(pollRef.current);
        }
        // Timeout after 3 minutes — show results anyway
        if (Date.now() - startTimeRef.current > 180000) {
          setAllReady(true);
          if (pollRef.current) clearInterval(pollRef.current);
        }
      } catch {}
    }, 4000);

    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [data, sessionId]);

  useEffect(() => {
    if (!data || !allReady) return;

    const observerOptions = {
      root: null,
      rootMargin: "-20% 0px -70% 0px",
      threshold: 0,
    };

    const observerCallback = (entries: IntersectionObserverEntry[]) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveSection(entry.target.id);
          entry.target.classList.add("visible");
        }
      });
    };

    const observer = new IntersectionObserver(observerCallback, observerOptions);
    SECTIONS.forEach((sec) => {
      const el = document.getElementById(sec.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [data, allReady]);

  const fetchSession = async () => {
    try {
      const res = await fetch(`http://localhost:8000/api/session/${sessionId}`);
      if (!res.ok) throw new Error("Session not found");
      const d = await res.json();
      setData(d);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateVideo = async (engineUrl: string) => {
    try {
      await fetch("http://localhost:8000/api/generate-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          script: data.summary,
          title: data.title,
          key_points: data.key_points,
          category: data.category,
          ai_engine_url: engineUrl || aiEngineUrl,
        }),
      });
      setData((prev: any) => ({ ...prev, video_status: "generating" }));
    } catch {}
  };

  const copyPrompt = () => {
    navigator.clipboard.writeText(data?.refined_prompt || "");
    const btn = document.getElementById("copy-prompt-btn");
    if (btn) {
      btn.innerText = "✓ Copied!";
      setTimeout(() => { btn.innerText = "Copy Prompt"; }, 2000);
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      window.scrollTo({
        top: el.offsetTop - 100,
        behavior: "smooth",
      });
    }
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  // ── Loading state: initial fetch ──
  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16 }}>
        <div className="bg-animated">
          <div className="bg-orb bg-orb-1" /><div className="bg-orb bg-orb-2" />
        </div>
        <div style={{ position: "relative", textAlign: "center" }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>⚡</div>
          <div style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: 8 }}>Auto Refining...</div>
          <div className="progress-bar" style={{ width: 200, margin: "0 auto" }}>
            <div className="progress-fill indeterminate" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16 }}>
        <div style={{ fontSize: 48 }}>😕</div>
        <h2>Session Not Found</h2>
        <button className="btn-primary" onClick={() => router.push("/")}>← Back to Search</button>
      </div>
    );
  }

  // ── Processing state: waiting for all sections including video ──
  if (!allReady) {
    const progress = Math.min(95, Math.floor((elapsedTime / 150) * 100));
    const currentStep = PROCESSING_STEPS[processingStep];

    return (
      <main style={{ minHeight: "100vh", position: "relative", overflow: "hidden" }}>
        <div className="bg-canvas">
          <div className="bg-mesh" />
          <div className="bg-grid" />
          <div className="orb orb-1" />
          <div className="orb orb-2" />
          <div className="orb orb-3" />
          <div className="particles">
            {PARTICLES.map(p => (
              <div key={p.id} className="particle" style={{ left: p.left, bottom: 0, width: p.size, height: p.size, background: p.color, animationDuration: p.dur, animationDelay: p.delay, "--px": p.px } as any} />
            ))}
          </div>
        </div>

        <div style={{ position: "relative", zIndex: 2, display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
          <div style={{ textAlign: "center", maxWidth: 560, padding: "0 24px" }}>
            {/* Title */}
            <div style={{ fontSize: 56, marginBottom: 20, animation: "pulse 2s ease-in-out infinite" }}>⚡</div>
            <h1 style={{ fontSize: "2rem", fontWeight: 900, marginBottom: 8 }}>
              <span className="gradient-text">Processing Your Query</span>
            </h1>
            <p style={{ color: "var(--text-secondary)", fontSize: 15, marginBottom: 32 }}>
              &ldquo;{data.query}&rdquo;
            </p>

            {/* Progress bar */}
            <div style={{ width: "100%", height: 6, background: "rgba(255,255,255,0.08)", borderRadius: 3, overflow: "hidden", marginBottom: 16 }}>
              <div style={{
                width: `${progress}%`,
                height: "100%",
                background: "linear-gradient(90deg, #8b5cf6, #06b6d4, #34d399)",
                borderRadius: 3,
                transition: "width 1s ease",
              }} />
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 32 }}>
              <span style={{ fontSize: 13, color: "var(--text-muted)" }}>{progress}%</span>
              <span style={{ fontSize: 13, color: "var(--text-muted)" }}>{formatTime(elapsedTime)} elapsed</span>
            </div>

            {/* Current step */}
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "center", gap: 12,
              padding: "16px 24px", background: "var(--bg-card)", border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)", marginBottom: 24,
            }}>
              <span style={{ fontSize: 24, animation: "pulse 1.5s ease-in-out infinite" }}>{currentStep.icon}</span>
              <span style={{ fontSize: 15, fontWeight: 600, color: "var(--text-primary)" }}>{currentStep.label}</span>
              <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
            </div>

            {/* Checklist */}
            <div style={{
              textAlign: "left", padding: "20px 24px",
              background: "rgba(255,255,255,0.02)", border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
            }}>
              {SECTIONS.map((sec, i) => {
                const isReady = i <= processingStep;
                const isCurrent = i === processingStep;
                return (
                  <div key={sec.id} style={{
                    display: "flex", alignItems: "center", gap: 12, padding: "8px 0",
                    borderBottom: i < SECTIONS.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none",
                    opacity: isReady ? 1 : 0.35,
                    transition: "opacity 0.5s ease",
                  }}>
                    <span style={{ fontSize: 18 }}>
                      {isReady && !isCurrent ? "✅" : isCurrent ? sec.icon : "⬜"}
                    </span>
                    <span style={{
                      fontSize: 14, fontWeight: isCurrent ? 700 : 400,
                      color: isCurrent ? "var(--accent-purple)" : isReady ? "var(--text-secondary)" : "var(--text-muted)",
                    }}>
                      {sec.label}
                    </span>
                    {isCurrent && <div className="spinner" style={{ width: 12, height: 12, borderWidth: 1.5, marginLeft: "auto" }} />}
                  </div>
                );
              })}
            </div>

            <p style={{ marginTop: 20, fontSize: 12, color: "var(--text-muted)" }}>
              Maximum processing time: 3 minutes
            </p>
          </div>
        </div>
      </main>
    );
  }

  // ── All ready: show full results ──
  const categoryColorHex = data.category_color || "#8b5cf6";

  return (
    <main style={{ minHeight: "100vh", position: "relative" }}>
      {/* ── Background ── */}
      <div className="bg-canvas">
        <div className="bg-mesh" />
        <div className="bg-grid" />
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="particles">
          {PARTICLES.map(p => (
            <div key={p.id} className="particle" style={{ left: p.left, bottom: 0, width: p.size, height: p.size, background: p.color, animationDuration: p.dur, animationDelay: p.delay, "--px": p.px } as any} />
          ))}
        </div>
      </div>

      <div className="result-layout">
        {/* ── Sticky Sidebar ── */}
        <aside className="sticky-nav">
          <button className="btn-secondary" onClick={() => router.push("/")} style={{ marginBottom: 20, width: "100%", justifyContent: "center" }}>
            ← New Search
          </button>
          {SECTIONS.map((sec) => (
            <button
              key={sec.id}
              onClick={() => scrollToSection(sec.id)}
              className={`nav-link ${activeSection === sec.id ? "active" : ""}`}
            >
              <span className="nav-link-icon">{sec.icon}</span>
              {sec.label}
            </button>
          ))}
        </aside>

        {/* ── Content Flow ── */}
        <div className="content-flow">
          {/* Section: Overview */}
          <section id="overview" className="result-section visible">
            <div className="glass-card" style={{ padding: 32 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                <span className="badge" style={{ background: `${categoryColorHex}20`, color: categoryColorHex, border: `1px solid ${categoryColorHex}40` }}>
                  {data.category_icon} {data.category.toUpperCase()}
                </span>
                <span style={{ color: "var(--text-muted)", fontSize: 12 }}>Original: &quot;{data.query}&quot;</span>
              </div>
              <h1 style={{ fontSize: "2.5rem", fontWeight: 900, marginBottom: 16, lineHeight: 1.1 }}>{data.title}</h1>
              <p style={{ color: "var(--text-secondary)", fontSize: 17, lineHeight: 1.7, marginBottom: 24 }}>{data.summary}</p>
              
              {/* Enhanced Prompt */}
              <div style={{ padding: 16, background: "rgba(167,139,250,0.05)", border: "1px solid var(--border)", borderRadius: "var(--radius-md)" } as any}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <span style={{ color: "var(--accent-purple)", fontSize: 12, fontWeight: 700 }}>✨ AUTO-ENHANCED PROMPT</span>
                  <button id="copy-prompt-btn" className="btn-secondary" style={{ fontSize: 11, padding: "4px 10px" }} onClick={copyPrompt}>Copy Prompt</button>
                </div>
                <p style={{ color: "var(--text-muted)", fontSize: 13, fontStyle: "italic" }}>{data.refined_prompt}</p>
              </div>
            </div>
          </section>

          {/* Section: Key Points */}
          <section id="key-points" className="result-section">
            <div className="section-header">
              <div className="section-icon">⚡</div>
              <h2>Key Takeaways</h2>
            </div>
            <div className="key-points-grid">
              {(data.key_points || []).map((point: string, i: number) => (
                <div key={i} className="glass-card" style={{ padding: 20, display: "flex", gap: 16 }}>
                  <span style={{ width: 28, height: 28, borderRadius: "50%", background: `${categoryColorHex}20`, color: categoryColorHex, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, flexShrink: 0 }}>{i + 1}</span>
                  <p style={{ color: "var(--text-secondary)", fontSize: 15, lineHeight: 1.6 }}>{point}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Section: Process Map */}
          <section id="chart" className="result-section">
            <div className="section-header">
              <div className="section-icon">📊</div>
              <h2>Process Map</h2>
            </div>
            <div className="glass-card" style={{ padding: 32 }}>
              <ChartViewer mermaidCode={data.chart?.mermaid_code || ""} title={data.chart?.title || "Overview"} />
            </div>
          </section>

          {/* Section: AI Video */}
          <section id="video" className="result-section">
            <div className="section-header">
              <div className="section-icon">🎬</div>
              <h2>AI Video Presentation</h2>
            </div>
            <VideoPlayer
              sessionId={sessionId}
              initialStatus={data.video_status || "none"}
              initialUrl={data.video_url}
              categoryColor={categoryColorHex}
              aiEngineUrl={aiEngineUrl}
              onRequestGenerate={handleGenerateVideo}
            />
          </section>

          {/* Section: Deep Dive */}
          <section id="content" className="result-section">
            <div className="section-header">
              <div className="section-icon">📄</div>
              <h2>Expert Deep Dive</h2>
            </div>
            <div className="glass-card" style={{ padding: 32 }}>
              <div className="markdown-content" dangerouslySetInnerHTML={{ __html: renderMarkdown(data.detailed_content || "") }} />
            </div>
          </section>

          {/* Section: Learning Roadmap */}
          <section id="learning" className="result-section">
            <div className="section-header">
              <div className="section-icon">🎯</div>
              <h2>Learning Roadmap</h2>
            </div>
            <div className="glass-card" style={{ padding: 32, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32 }}>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16, color: "var(--accent-purple)" }}>📚 Core Objectives</h3>
                <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 12 }}>
                  {data.learning_objectives?.map((obj: string, i: number) => (
                    <li key={i} style={{ display: "flex", gap: 10, fontSize: 14, color: "var(--text-secondary)" }}>
                      <span style={{ color: "var(--accent-purple)" }}>•</span> {obj}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16, color: "var(--accent-green)" }}>🚀 Target Outcomes</h3>
                <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 12 }}>
                  {data.learning_outcomes?.map((out: string, i: number) => (
                    <li key={i} style={{ display: "flex", gap: 10, fontSize: 14, color: "var(--text-secondary)" }}>
                      <span style={{ color: "var(--accent-green)" }}>✓</span> {out}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* Section: Quiz */}
          <section id="quiz" className="result-section" style={{ marginBottom: 100 }}>
            <div className="section-header">
              <div className="section-icon">🧠</div>
              <h2>Knowledge Check</h2>
            </div>
            <QuizInline questions={data.quiz || []} />
          </section>
        </div>
      </div>

      <button
        className={`scroll-top-btn ${showScrollTop ? "visible" : ""}`}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      >
        ↑
      </button>

      <footer className="app-footer" style={{ position: "relative", zIndex: 1 }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", display: "flex", justifyContent: "space-between", padding: "0 20px" }}>
          <span>Prepared by G Jeberson Joseph</span>
          <span>Python for Data Science Project</span>
        </div>
      </footer>
    </main>
  );
}

// Simple markdown renderer
function renderMarkdown(text: string): string {
  if (!text) return "";
  return text
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/gs, '<ul>$&</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/^(?!<[hul])(.+)$/gm, (match) => match.trim() ? `<p>${match}</p>` : '');
}
