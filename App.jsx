import { useState } from "react";
import JobMatcher from "./JobMatcher.jsx";
import CVChecker from "./CVChecker.jsx";

const TABS = [
  { id: "jobs", label: "🌍 Find Matching Jobs" },
  { id: "cv", label: "📁 CV Checker" },
];

export default function App() {
  const [tab, setTab] = useState("jobs");

  return (
    <div style={{ fontFamily: "'Segoe UI',-apple-system,sans-serif", minHeight: "100vh", background: "#f8fafc" }}>
      <div style={{ background: "linear-gradient(135deg,#0f172a 0%,#1e3a5f 60%,#0f4c75 100%)", color: "#fff", padding: "20px 24px 0" }}>
        <div style={{ fontSize: 10, letterSpacing: 2, color: "#94a3b8", textTransform: "uppercase", marginBottom: 4 }}>
          Danish Hassan · Job Hunting Toolkit
        </div>
        <h1 style={{ margin: "0 0 14px", fontSize: 20, fontWeight: 900 }}>Live jobs, matched to your CV</h1>
        <div style={{ display: "flex", gap: 4 }}>
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                background: tab === t.id ? "#1e3a5f" : "transparent",
                color: tab === t.id ? "#fff" : "#94a3b8",
                border: "none",
                padding: "10px 16px",
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
                borderBottom: tab === t.id ? "2px solid #3b82f6" : "2px solid transparent",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "jobs" && <JobMatcher />}
      {tab === "cv" && <CVChecker />}
    </div>
  );
}
