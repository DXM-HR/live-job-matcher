import { useState, useRef } from "react";

const SEVERITY_COLOR = {
  critical: { bg: "#fee2e2", text: "#dc2626" },
  moderate: { bg: "#fef3c7", text: "#b45309" },
  minor: { bg: "#e0f2fe", text: "#0369a1" },
};

function ScoreGauge({ score }) {
  const color = score >= 80 ? "#16a34a" : score >= 60 ? "#d97706" : "#dc2626";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div
        style={{
          width: 72,
          height: 72,
          borderRadius: "50%",
          background: `conic-gradient(${color} ${score * 3.6}deg, #e2e8f0 0deg)`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: "50%",
            background: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 900,
            fontSize: 18,
            color,
          }}
        >
          {score}
        </div>
      </div>
      <div>
        <div style={{ fontWeight: 800, fontSize: 14, color: "#1e293b" }}>CV Score</div>
        <div style={{ fontSize: 12, color: "#64748b" }}>out of 100</div>
      </div>
    </div>
  );
}

export default function CVChecker() {
  const [cvText, setCvText] = useState("");
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setFileName(file.name);
    setResult(null);
    if (!file.name.toLowerCase().endsWith(".txt")) {
      setError("This checker reads .txt files directly. For PDF/Word, open the file, select all text (Ctrl+A), copy (Ctrl+C), and paste below.");
      return;
    }
    const text = await file.text();
    setCvText(text);
  }

  async function runCheck() {
    if (!cvText || cvText.trim().length < 30) {
      setError("Paste your CV text or upload a .txt file first.");
      return;
    }
    setError("");
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/check-cv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Check failed.");
      setResult(data);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ padding: "20px 20px 40px", maxWidth: 900, margin: "0 auto" }}>
      <h2 style={{ fontSize: 20, fontWeight: 900, color: "#1e293b", marginBottom: 4 }}>📁 CV Checker</h2>
      <p style={{ color: "#64748b", fontSize: 13, marginBottom: 20 }}>
        Instant CV score and specific fixes — no AI needed, runs on the server in milliseconds.
      </p>

      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: 20, marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
          <button
            onClick={() => fileInputRef.current?.click()}
            style={{ background: "#3b82f6", color: "#fff", border: "none", borderRadius: 8, padding: "10px 18px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
          >
            Choose .txt File
          </button>
          <input ref={fileInputRef} type="file" accept=".txt" onChange={handleFile} style={{ display: "none" }} />
          {fileName && <span style={{ alignSelf: "center", fontSize: 12, color: "#475569" }}>📄 {fileName}</span>}
        </div>

        <textarea
          value={cvText}
          onChange={(e) => setCvText(e.target.value)}
          placeholder="...or paste your CV text here"
          style={{ width: "100%", minHeight: 180, border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, fontSize: 13, fontFamily: "inherit", resize: "vertical", boxSizing: "border-box" }}
        />

        {error && (
          <div style={{ marginTop: 10, background: "#fee2e2", color: "#dc2626", borderRadius: 8, padding: "8px 12px", fontSize: 12 }}>
            ⚠️ {error}
          </div>
        )}

        <button
          onClick={runCheck}
          disabled={loading}
          style={{ marginTop: 14, background: loading ? "#94a3b8" : "#0f172a", color: "#fff", border: "none", borderRadius: 10, padding: "12px 22px", fontWeight: 800, fontSize: 13, cursor: loading ? "default" : "pointer" }}
        >
          {loading ? "Checking…" : "🔍 Check My CV"}
        </button>
      </div>

      {result && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: 20, display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <ScoreGauge score={result.score} />
            <div style={{ fontSize: 12, color: "#64748b" }}>{result.wordCount} words · {result.mistakes.length} issue(s) found</div>
          </div>

          <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 14, padding: 16 }}>
            <div style={{ fontWeight: 800, fontSize: 12, color: "#16a34a", marginBottom: 8 }}>✅ Strengths</div>
            {result.strengths.map((s) => (
              <div key={s} style={{ fontSize: 12, color: "#166534", marginBottom: 4 }}>• {s}</div>
            ))}
          </div>

          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: 20 }}>
            <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 800, color: "#1e293b" }}>
              🛠️ Issues Found ({result.mistakes.length})
            </h3>
            {result.mistakes.length === 0 && <div style={{ fontSize: 13, color: "#16a34a" }}>No major issues detected — nice work!</div>}
            {result.mistakes.map((m, i) => {
              const sev = SEVERITY_COLOR[m.severity];
              return (
                <div key={i} style={{ borderLeft: `3px solid ${sev.text}`, background: sev.bg, borderRadius: 8, padding: "10px 12px", marginBottom: 8 }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: sev.text, textTransform: "uppercase", marginBottom: 4 }}>{m.severity}</div>
                  <div style={{ fontSize: 12, color: "#1e293b", marginBottom: 3 }}>{m.problem}</div>
                  <div style={{ fontSize: 12, color: "#334155", fontStyle: "italic" }}>Fix: {m.fix}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
