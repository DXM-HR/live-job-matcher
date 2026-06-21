import { useState, useRef } from "react";

const COUNTRIES = [
  { code: "germany", flag: "🇩🇪", name: "Germany" },
  { code: "new zealand", flag: "🇳🇿", name: "New Zealand" },
  { code: "canada", flag: "🇨🇦", name: "Canada" },
];

function scoreColor(score) {
  if (score >= 60) return { bg: "#dcfce7", text: "#16a34a" };
  if (score >= 30) return { bg: "#fef9c3", text: "#d97706" };
  return { bg: "#f1f5f9", text: "#64748b" };
}

function JobResultCard({ job }) {
  const c = scoreColor(job.matchScore);
  const salary =
    job.salary_min && job.salary_max
      ? `${Math.round(job.salary_min).toLocaleString()} – ${Math.round(job.salary_max).toLocaleString()}`
      : null;
  const daysAgo = job.created
    ? Math.floor((Date.now() - new Date(job.created).getTime()) / 86400000)
    : null;

  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #e2e8f0",
        borderRadius: 14,
        padding: "16px 18px",
        marginBottom: 12,
        display: "flex",
        justifyContent: "space-between",
        gap: 12,
        flexWrap: "wrap",
      }}
    >
      <div style={{ flex: 1, minWidth: 220 }}>
        <div style={{ fontWeight: 700, fontSize: 15, color: "#1e293b", marginBottom: 4 }}>
          {job.title}
        </div>
        <div style={{ color: "#475569", fontSize: 13, marginBottom: 4 }}>
          {job.company} · {job.location}
        </div>
        <div style={{ color: "#64748b", fontSize: 12, marginBottom: 8 }}>
          {salary ? `💰 ${salary}` : ""} {daysAgo !== null ? ` · 📅 ${daysAgo === 0 ? "Today" : daysAgo + "d ago"}` : ""}
        </div>
        <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>{job.description}</div>
        {job.matchedSkills?.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
            {job.matchedSkills.map((s) => (
              <span
                key={s}
                style={{
                  background: "#f1f5f9",
                  color: "#334155",
                  fontSize: 10,
                  borderRadius: 7,
                  padding: "2px 7px",
                }}
              >
                {s}
              </span>
            ))}
          </div>
        )}
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8, minWidth: 90 }}>
        <span
          style={{
            background: c.bg,
            color: c.text,
            borderRadius: 16,
            padding: "3px 12px",
            fontWeight: 800,
            fontSize: 14,
          }}
        >
          {job.matchScore}%
        </span>
        <a
          href={job.applyUrl}
          target="_blank"
          rel="noreferrer"
          style={{
            background: "#0f172a",
            color: "#fff",
            borderRadius: 8,
            padding: "6px 14px",
            fontSize: 12,
            fontWeight: 700,
            textDecoration: "none",
          }}
        >
          Apply →
        </a>
      </div>
    </div>
  );
}

export default function JobMatcher() {
  const [cvText, setCvText] = useState("");
  const [country, setCountry] = useState("germany");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState(null);
  const fileInputRef = useRef(null);

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".txt")) {
      setError("This version reads .txt files directly. For PDF/Word, open the file, select all (Ctrl+A), copy (Ctrl+C), and paste below.");
      return;
    }
    setError("");
    const text = await file.text();
    setCvText(text);
  }

  async function findJobs() {
    if (!cvText || cvText.trim().length < 30) {
      setError("Upload a .txt CV or paste your CV text first.");
      return;
    }
    setError("");
    setLoading(true);
    setResults(null);
    try {
      const res = await fetch("/api/match-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvText, country }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Search failed.");
      setResults(data);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ padding: "20px 20px 40px", maxWidth: 900, margin: "0 auto" }}>
      <h2 style={{ fontSize: 20, fontWeight: 900, color: "#1e293b", marginBottom: 4 }}>
        🌍 Live Job Matcher
      </h2>
      <p style={{ color: "#64748b", fontSize: 13, marginBottom: 20 }}>
        Live listings, refreshed every search · Apply goes straight to the real job posting
      </p>

        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: 20, marginBottom: 18 }}>
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontWeight: 800, fontSize: 12, color: "#475569", marginBottom: 8, textTransform: "uppercase" }}>
              1. Choose a country
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {COUNTRIES.map((c) => (
                <button
                  key={c.code}
                  onClick={() => setCountry(c.code)}
                  style={{
                    border: country === c.code ? "2px solid #3b82f6" : "1px solid #e2e8f0",
                    background: country === c.code ? "#eff6ff" : "#fff",
                    borderRadius: 10,
                    padding: "8px 16px",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  {c.flag} {c.name}
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: 14 }}>
            <div style={{ fontWeight: 800, fontSize: 12, color: "#475569", marginBottom: 8, textTransform: "uppercase" }}>
              2. Add your CV
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
              <button
                onClick={() => fileInputRef.current?.click()}
                style={{ background: "#3b82f6", color: "#fff", border: "none", borderRadius: 8, padding: "8px 16px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
              >
                Choose .txt File
              </button>
              <input ref={fileInputRef} type="file" accept=".txt" onChange={handleFile} style={{ display: "none" }} />
            </div>
            <textarea
              value={cvText}
              onChange={(e) => setCvText(e.target.value)}
              placeholder="...or paste your CV text here"
              style={{ width: "100%", minHeight: 140, border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, fontSize: 13, fontFamily: "inherit", resize: "vertical", boxSizing: "border-box" }}
            />
          </div>

          {error && (
            <div style={{ marginBottom: 12, background: "#fee2e2", color: "#dc2626", borderRadius: 8, padding: "8px 12px", fontSize: 12 }}>
              ⚠️ {error}
            </div>
          )}

          <button
            onClick={findJobs}
            disabled={loading}
            style={{
              background: loading ? "#94a3b8" : "#0f172a",
              color: "#fff",
              border: "none",
              borderRadius: 10,
              padding: "12px 22px",
              fontWeight: 800,
              fontSize: 13,
              cursor: loading ? "default" : "pointer",
            }}
          >
            {loading ? "Searching live jobs…" : "🔍 Find Matching Jobs"}
          </button>
        </div>

        {results && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
              <div style={{ fontSize: 13, color: "#475569" }}>
                Detected role: <strong>{results.role}</strong> · {results.totalFound ?? 0} live jobs found
              </div>
              <button
                onClick={findJobs}
                disabled={loading}
                style={{ background: "#f1f5f9", color: "#334155", border: "1px solid #e2e8f0", borderRadius: 8, padding: "6px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
              >
                ↻ Refresh results
              </button>
            </div>

            {results.note && (
              <div style={{ marginBottom: 12, background: "#fef3c7", color: "#92400e", borderRadius: 8, padding: "10px 12px", fontSize: 12 }}>
                {results.note}
              </div>
            )}

            {results.jobs?.length === 0 && !results.note && (
              <div style={{ color: "#64748b", fontSize: 13 }}>No matching jobs found right now — try refreshing or a different country.</div>
            )}

            {results.jobs?.map((job) => <JobResultCard key={job.id} job={job} />)}
          </div>
        )}
    </div>
  );
}
