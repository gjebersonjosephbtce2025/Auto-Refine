"use client";

import { useState, useEffect } from "react";

interface VideoPlayerProps {
  sessionId: string;
  initialStatus: string;
  initialUrl?: string;
  categoryColor: string;
  aiEngineUrl?: string;
  onRequestGenerate: (aiEngineUrl: string) => void;
}

export default function VideoPlayer({
  sessionId,
  initialStatus,
  initialUrl,
  categoryColor,
  aiEngineUrl,
  onRequestGenerate,
}: VideoPlayerProps) {
  const [status, setStatus] = useState(initialStatus);
  const [videoUrl, setVideoUrl] = useState(initialUrl);
  const [progress, setProgress] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  // Poll for status while generating
  useEffect(() => {
    if (status !== "generating") return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`http://localhost:8000/api/video-status/${sessionId}`);
        const data = await res.json();
        setStatus(data.status);
        if (data.video_url) setVideoUrl(data.video_url);
        if (data.status !== "generating") clearInterval(interval);
      } catch {}
    }, 3000);

    // Progress simulation
    const progressTimer = setInterval(() => {
      setProgress((p) => {
        if (p < 70) return p + 1.2;
        if (p < 90) return p + 0.5;
        if (p < 98) return p + 0.1;
        return p;
      });
      setElapsed((e) => e + 3);
    }, 3000);


    return () => {
      clearInterval(interval);
      clearInterval(progressTimer);
    };
  }, [status, sessionId]);

  if (status === "ready" && videoUrl) {
    return (
      <div>
        <h3 style={{
          fontSize: "0.85rem", fontWeight: 600, color: "var(--text-muted)",
          textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 16
        }}>🎬 AI Video Summary</h3>
        <div style={{
          borderRadius: "var(--radius-lg)", overflow: "hidden",
          border: "1px solid var(--border)", background: "#000"
        }}>
          <video
            id="result-video"
            controls
            style={{ width: "100%", display: "block", maxHeight: 380 }}
            src={videoUrl}
          >
            Your browser does not support video playback.
          </video>
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
          <a
            href={videoUrl}
            download="autorefine-summary.mp4"
            className="btn-secondary"
            id="download-video"
            style={{ fontSize: 13 }}
          >
            ⬇️ Download Video
          </a>
        </div>
      </div>
    );
  }

  if (status === "generating") {
    return (
      <div className="glass-card" style={{ padding: 24 }}>
        <h3 style={{
          fontSize: "0.85rem", fontWeight: 600, color: "var(--text-muted)",
          textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 16
        }}>🎬 Generating AI Video...</h3>

        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
          <div className="spinner" />
          <span style={{ color: "var(--text-secondary)", fontSize: 14 }}>
            {elapsed < 15 ? "Writing narration script..." :
             elapsed < 30 ? "Generating voiceover with edge-tts..." :
             elapsed < 50 ? "Creating visual slides..." :
             elapsed < 65 ? "Assembling video with FFmpeg..." :
             "Finalizing and uploading..."}
          </span>
        </div>

        <div className="progress-bar" style={{ marginBottom: 8 }}>
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text-muted)" }}>
          <span>~{Math.round(progress)}% complete</span>
          <span>{elapsed}s elapsed</span>
        </div>

        <div style={{
          marginTop: 16, padding: 12,
          background: "rgba(139,92,246,0.08)", borderRadius: "var(--radius-md)",
          color: "var(--text-muted)", fontSize: 12
        }}>
          💡 Video is being generated on Kaggle GPU using Gemma-7b. High-depth content may take 2–3 minutes to finalize.
        </div>

      </div>
    );
  }

  if (status === "failed") {
    return (
      <div className="glass-card" style={{ padding: 24, textAlign: "center" }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>⚠️</div>
        <p style={{ color: "var(--text-secondary)", marginBottom: 16, fontSize: 14 }}>
          Video generation failed. Make sure your Kaggle/Colab AI engine is running.
        </p>
        <button className="btn-primary" onClick={() => { onRequestGenerate(aiEngineUrl || ""); setStatus("generating"); }} id="retry-video">
          🔄 Retry
        </button>
      </div>
    );
  }

  // Status = "none" — show generate button
  return (
    <div className="glass-card" style={{ padding: 28, textAlign: "center" }}>
      <div style={{
        width: 64, height: 64, borderRadius: "50%",
        background: `${categoryColor}20`, border: `1px solid ${categoryColor}40`,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 28, margin: "0 auto 16px"
      }}>🎬</div>
      <h3 style={{ fontWeight: 700, marginBottom: 8 }}>Generate AI Video Summary</h3>
      <p style={{ color: "var(--text-secondary)", fontSize: 14, marginBottom: 20 }}>
        Get a 90-second AI-narrated video with animated slides — generated entirely on your Kaggle/Colab GPU in under 2 minutes.
      </p>

      {aiEngineUrl ? (
        <div style={{
          padding: "10px 14px", marginBottom: 16,
          background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.25)",
          borderRadius: "var(--radius-md)", fontSize: 13, color: "#6ee7b7"
        }}>
          ✅ Using AI Engine: <code style={{ fontFamily: "monospace" }}>{aiEngineUrl.slice(0, 40)}...</code>
        </div>
      ) : (
        <div style={{
          padding: "10px 14px", marginBottom: 16,
          background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.25)",
          borderRadius: "var(--radius-md)", fontSize: 13, color: "#fcd34d"
        }}>
          ⚠️ No AI engine configured. Go to ⚙️ Settings on the home page to add your ngrok URL.
        </div>
      )}

      <button
        className="btn-primary"
        onClick={() => { onRequestGenerate(aiEngineUrl || ""); setStatus("generating"); }}
        disabled={!aiEngineUrl}
        id="generate-video-btn"
        style={{ width: "100%" }}
      >
        🎬 Generate AI Video (~90 seconds)
      </button>
    </div>
  );
}
