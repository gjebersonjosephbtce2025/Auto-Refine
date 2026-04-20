"use client";

import { useEffect, useRef, useState } from "react";

interface ChartViewerProps {
  mermaidCode: string;
  title: string;
}

export default function ChartViewer({ mermaidCode, title }: ChartViewerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    let isMounted = true;
    if (!mermaidCode || !ref.current) return;

    const renderChart = async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: "dark",
          themeVariables: {
            primaryColor: "#8b5cf6",
            primaryTextColor: "#f1f5f9",
            primaryBorderColor: "#6d28d9",
            lineColor: "#475569",
            secondaryColor: "#1e1b4b",
            tertiaryColor: "#0f172a",
            background: "#111827",
            mainBkg: "#1e293b",
            nodeBorder: "#4c1d95",
            clusterBkg: "#1e293b",
            titleColor: "#f1f5f9",
            edgeLabelBackground: "#1e293b",
            fontFamily: "Inter, sans-serif",
          },
          flowchart: { curve: "basis", useMaxWidth: true },
        });

        const id = `chart-${Date.now()}`;
        const { svg } = await mermaid.render(id, mermaidCode);
        
        if (isMounted && ref.current) {
          ref.current.innerHTML = svg;
          setRendered(true);
        }
      } catch (e) {
        console.error("Mermaid render error:", e);
        if (isMounted) setError(true);
      }
    };

    renderChart();
    return () => { isMounted = false; };
  }, [mermaidCode]);

  if (error) {
    return (
      <div style={{
        padding: 24, textAlign: "center",
        color: "var(--text-muted)", border: "1px dashed var(--border)",
        borderRadius: "var(--radius-md)"
      }}>
        <div style={{ fontSize: 32, marginBottom: 8 }}>📊</div>
        <p style={{ fontSize: 14 }}>Chart could not be rendered</p>
        <pre style={{
          marginTop: 12, padding: 12, background: "var(--bg-secondary)",
          borderRadius: "var(--radius-sm)", fontSize: 11, textAlign: "left",
          overflow: "auto", color: "var(--text-muted)", maxHeight: 200
        }}>{mermaidCode}</pre>
      </div>
    );
  }

  return (
    <div style={{ width: "100%" }}>
      {title && (
        <h3 style={{
          fontSize: "0.85rem", fontWeight: 600, color: "var(--text-muted)",
          textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 16
        }}>
          📊 {title}
        </h3>
      )}
      <div
        style={{
          background: "var(--bg-secondary)", borderRadius: "var(--radius-md)",
          padding: 24, overflow: "auto", minHeight: 200,
          position: "relative",
          display: "flex", alignItems: "center", justifyContent: "center"
        }}
      >
        {!rendered && !error && (
          <div style={{ display: "flex", gap: 12, alignItems: "center", color: "var(--text-muted)" }}>
            <div className="spinner" />
            <span style={{ fontSize: 14 }}>Rendering process map...</span>
          </div>
        )}
        <div 
          ref={ref} 
          style={{ width: "100%", display: rendered ? "block" : "none" }} 
        />
      </div>
    </div>
  );
}

