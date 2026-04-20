"use client";

import { useState } from "react";

interface QuizQuestion {
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

interface QuizModalProps {
  questions: QuizQuestion[];
  onClose: () => void;
}

export default function QuizModal({ questions, onClose }: QuizModalProps) {
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [answers, setAnswers] = useState<boolean[]>([]);

  const q = questions[current];

  const handleSelect = (idx: number) => {
    if (showAnswer) return;
    setSelected(idx);
    setShowAnswer(true);
    const isCorrect = idx === q.correct_index;
    if (isCorrect) setScore((s) => s + 1);
    setAnswers((prev) => [...prev, isCorrect]);
  };

  const handleNext = () => {
    if (current + 1 >= questions.length) {
      setFinished(true);
    } else {
      setCurrent((c) => c + 1);
      setSelected(null);
      setShowAnswer(false);
    }
  };

  const getOptionStyle = (idx: number) => {
    if (!showAnswer) {
      return selected === idx
        ? { background: "rgba(139,92,246,0.2)", border: "1px solid var(--accent-purple)" }
        : { background: "var(--bg-glass)", border: "1px solid var(--border)" };
    }
    if (idx === q.correct_index) {
      return { background: "rgba(16,185,129,0.15)", border: "1px solid var(--accent-green)" };
    }
    if (idx === selected && idx !== q.correct_index) {
      return { background: "rgba(239,68,68,0.15)", border: "1px solid var(--accent-red)" };
    }
    return { background: "var(--bg-glass)", border: "1px solid var(--border)", opacity: 0.5 };
  };

  const scorePercent = Math.round((score / questions.length) * 100);

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 1000,
      background: "rgba(0,0,0,0.8)", backdropFilter: "blur(8px)",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 24
    }}>
      <div className="glass-card" style={{
        width: "100%", maxWidth: 600,
        background: "var(--bg-card)", border: "1px solid var(--border-hover)",
        borderRadius: "var(--radius-xl)", padding: 32, position: "relative"
      }}>
        <button
          id="quiz-close"
          onClick={onClose}
          style={{
            position: "absolute", top: 16, right: 16,
            background: "var(--bg-glass)", border: "1px solid var(--border)",
            color: "var(--text-muted)", borderRadius: "var(--radius-full)",
            width: 32, height: 32, cursor: "pointer", fontSize: 16,
            display: "flex", alignItems: "center", justifyContent: "center"
          }}
        >✕</button>

        {!finished ? (
          <>
            {/* Header */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <span style={{ color: "var(--text-muted)", fontSize: 13 }}>
                  Question {current + 1} of {questions.length}
                </span>
                <span style={{ color: "var(--accent-green)", fontSize: 13, fontWeight: 600 }}>
                  Score: {score}/{current + (showAnswer ? 1 : 0)}
                </span>
              </div>
              {/* Progress */}
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${((current) / questions.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Question */}
            <h3 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: 20, color: "var(--text-primary)" }}>
              🧠 {q.question}
            </h3>

            {/* Options */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
              {q.options.map((opt, idx) => (
                <button
                  key={idx}
                  id={`quiz-option-${idx}`}
                  onClick={() => handleSelect(idx)}
                  style={{
                    ...getOptionStyle(idx),
                    padding: "12px 16px", borderRadius: "var(--radius-md)",
                    cursor: showAnswer ? "default" : "pointer",
                    display: "flex", alignItems: "center", gap: 12,
                    textAlign: "left", transition: "all 0.2s ease",
                    color: "var(--text-primary)", fontSize: 14, fontFamily: "inherit"
                  }}
                >
                  <span style={{
                    width: 28, height: 28, borderRadius: "50%",
                    background: "var(--bg-secondary)", display: "flex",
                    alignItems: "center", justifyContent: "center",
                    fontSize: 12, fontWeight: 700, flexShrink: 0
                  }}>
                    {["A", "B", "C", "D"][idx]}
                  </span>
                  {opt}
                  {showAnswer && idx === q.correct_index && <span style={{ marginLeft: "auto" }}>✅</span>}
                  {showAnswer && idx === selected && idx !== q.correct_index && <span style={{ marginLeft: "auto" }}>❌</span>}
                </button>
              ))}
            </div>

            {/* Explanation */}
            {showAnswer && q.explanation && (
              <div style={{
                padding: 14, background: "rgba(139,92,246,0.1)",
                border: "1px solid rgba(139,92,246,0.2)", borderRadius: "var(--radius-md)",
                color: "var(--text-secondary)", fontSize: 13, marginBottom: 20, lineHeight: 1.7
              }}>
                💡 {q.explanation}
              </div>
            )}

            {showAnswer && (
              <button className="btn-primary" onClick={handleNext} id="quiz-next" style={{ width: "100%" }}>
                {current + 1 >= questions.length ? "See Results 🏆" : "Next Question →"}
              </button>
            )}
          </>
        ) : (
          /* Results Screen */
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 64, marginBottom: 16 }}>
              {scorePercent >= 80 ? "🏆" : scorePercent >= 60 ? "🎯" : "📚"}
            </div>
            <h2 style={{ fontSize: "1.5rem", fontWeight: 900, marginBottom: 8 }}>Quiz Complete!</h2>
            <div className="gradient-text" style={{ fontSize: "3rem", fontWeight: 900, marginBottom: 8 }}>
              {scorePercent}%
            </div>
            <p style={{ color: "var(--text-secondary)", marginBottom: 24 }}>
              You got {score} out of {questions.length} questions correct
            </p>

            {/* Answer review */}
            <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 24 }}>
              {answers.map((correct, i) => (
                <div key={i} style={{
                  width: 32, height: 32, borderRadius: "50%",
                  background: correct ? "rgba(16,185,129,0.2)" : "rgba(239,68,68,0.2)",
                  border: `1px solid ${correct ? "var(--accent-green)" : "var(--accent-red)"}`,
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14
                }}>
                  {correct ? "✓" : "✗"}
                </div>
              ))}
            </div>

            <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
              <button className="btn-secondary" onClick={() => {
                setCurrent(0); setSelected(null); setShowAnswer(false);
                setScore(0); setFinished(false); setAnswers([]);
              }} id="quiz-retry">🔄 Try Again</button>
              <button className="btn-primary" onClick={onClose} id="quiz-done">Done</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
