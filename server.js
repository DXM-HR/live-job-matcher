// server.js
// A single Node/Express server for Render.com.
// Serves the built React frontend AND the two API endpoints:
//   POST /api/match-jobs  -> live job search + scoring (Adzuna)
//   POST /api/check-cv    -> instant rule-based CV scoring (no AI, no key needed)

import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "2mb" }));

// ══════════════════════════════════════════════════════════════════════════
// JOB MATCHING (live Adzuna search + scoring)
// ══════════════════════════════════════════════════════════════════════════
const ADZUNA_COUNTRY_CODES = {
  germany: "de",
  "new zealand": "nz",
  canada: "ca",
};

const SKILL_DICTIONARY = [
  "accounting", "accountant", "bookkeeping", "payroll", "tax", "audit", "reconciliation",
  "accounts payable", "accounts receivable", "ap", "ar", "ifrs", "gaap", "budgeting",
  "financial reporting", "erp", "odoo", "sap", "quickbooks", "tally", "xero", "excel",
  "powerpoint", "word", "vba", "power bi", "data analysis", "data entry",
  "customer service", "sales", "marketing", "seo", "social media", "content writing",
  "project management", "scrum", "agile", "operations", "logistics", "supply chain",
  "procurement", "hr", "recruitment", "administration", "office management",
  "javascript", "python", "java", "sql", "react", "node", "html", "css", "aws", "azure",
  "machine learning", "data science", "cybersecurity", "network administration",
  "graphic design", "video editing", "ui/ux", "figma", "adobe", "photoshop",
  "nursing", "healthcare", "medical", "pharmacy", "teaching", "education", "training",
  "engineering", "mechanical", "electrical", "civil", "construction", "architecture",
  "legal", "paralegal", "compliance", "banking", "finance", "investment", "insurance",
  "english", "german", "french", "arabic", "communication", "leadership", "management",
];

function wordMatch(needle, haystack) {
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`, "i").test(haystack);
}

function extractSkillsFromCV(text) {
  const lower = text.toLowerCase();
  const found = SKILL_DICTIONARY.filter((skill) => wordMatch(skill, lower));
  return [...new Set(found)];
}

function guessRoleFromCV(text, skills) {
  const lower = text.toLowerCase();
  const titlePatterns = [
    "accountant", "bookkeeper", "auditor", "financial analyst",
    "software engineer", "developer", "data analyst", "project manager",
    "hr manager", "sales executive", "marketing manager", "customer service",
    "administrator", "operations manager", "supply chain", "nurse", "teacher",
    "engineer", "designer", "consultant",
  ];
  for (const t of titlePatterns) {
    if (lower.includes(t)) return t;
  }
  return skills[0] || "professional";
}

function scoreJobAgainstCV(job, cvSkills, cvRole) {
  const jobText = ((job.title || "") + " " + (job.description || "")).toLowerCase();
  let score = 0;
  let matchedSkills = [];

  cvSkills.forEach((skill) => {
    if (wordMatch(skill, jobText)) {
      score += 8;
      matchedSkills.push(skill);
    }
  });

  if (wordMatch(cvRole, jobText)) score += 20;

  if (job.created) {
    const daysAgo = (Date.now() - new Date(job.created).getTime()) / 86400000;
    if (daysAgo < 3) score += 5;
    else if (daysAgo < 7) score += 3;
  }

  score = Math.min(100, score);
  return { score, matchedSkills };
}

app.post("/api/match-jobs", async (req, res) => {
  const { cvText, country } = req.body || {};

  if (!cvText || cvText.trim().length < 30) {
    return res.status(400).json({ error: "CV text is missing or too short." });
  }

  const countryCode = ADZUNA_COUNTRY_CODES[(country || "").toLowerCase()];
  if (!countryCode) {
    return res.status(400).json({
      error: `Unsupported country. Supported: ${Object.keys(ADZUNA_COUNTRY_CODES).join(", ")}`,
    });
  }

  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;
  if (!appId || !appKey) {
    return res.status(500).json({
      error: "Server is missing ADZUNA_APP_ID / ADZUNA_APP_KEY environment variables.",
    });
  }

  const skills = extractSkillsFromCV(cvText);
  const role = guessRoleFromCV(cvText, skills);

  if (skills.length === 0) {
    return res.status(200).json({
      role,
      skills,
      jobs: [],
      note: "Couldn't detect clear skills from this CV text — try pasting more detail.",
    });
  }

  const searchQuery = [role, ...skills.slice(0, 2)].join(" ");

  try {
    const adzunaUrl =
      `https://api.adzuna.com/v1/api/jobs/${countryCode}/search/1` +
      `?app_id=${appId}&app_key=${appKey}` +
      `&results_per_page=30` +
      `&what=${encodeURIComponent(searchQuery)}` +
      `&content-type=application/json`;

    const adzunaRes = await fetch(adzunaUrl);
    if (!adzunaRes.ok) {
      const errText = await adzunaRes.text();
      return res.status(502).json({ error: "Adzuna API error: " + errText.slice(0, 300) });
    }
    const data = await adzunaRes.json();
    const rawJobs = data.results || [];

    const scored = rawJobs.map((job) => {
      const { score, matchedSkills } = scoreJobAgainstCV(job, skills, role);
      return {
        id: job.id,
        title: job.title,
        company: job.company?.display_name || "Unknown company",
        location: job.location?.display_name || country,
        salary_min: job.salary_min || null,
        salary_max: job.salary_max || null,
        created: job.created,
        description: (job.description || "").slice(0, 220) + "...",
        applyUrl: job.redirect_url,
        matchScore: score,
        matchedSkills,
      };
    });

    scored.sort((a, b) => b.matchScore - a.matchScore);

    return res.status(200).json({ role, skills, totalFound: scored.length, jobs: scored });
  } catch (err) {
    return res.status(500).json({ error: "Server error: " + err.message });
  }
});

// ══════════════════════════════════════════════════════════════════════════
// CV CHECKER (rule-based, instant, no AI key needed)
// ══════════════════════════════════════════════════════════════════════════
const WEAK_WORDS = ["responsible for", "worked on", "helped with", "duties included", "assisted in", "involved in", "did", "handled"];
const STRONG_VERBS = ["led", "managed", "achieved", "increased", "reduced", "built", "designed", "launched", "negotiated", "streamlined", "delivered", "improved", "automated", "reconciled", "implemented"];
const SECTION_KEYWORDS = {
  "Contact Info": ["email", "phone", "@", ".com"],
  "Summary/Objective": ["summary", "objective", "profile"],
  "Work Experience": ["experience", "employment", "work history"],
  "Education": ["education", "degree", "university", "b.com", "bachelor"],
  "Skills": ["skills", "proficient", "competenc"],
};

function analyzeCV(text) {
  const lower = text.toLowerCase();
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  const lines = text.split("\n").filter((l) => l.trim());

  const mistakes = [];
  let score = 100;

  if (wordCount < 150) {
    mistakes.push({ severity: "critical", problem: `CV is very short (${wordCount} words).`, fix: "Aim for 300–600 words covering experience, education, and skills in detail." });
    score -= 20;
  } else if (wordCount > 1000) {
    mistakes.push({ severity: "moderate", problem: `CV is quite long (${wordCount} words).`, fix: "Trim to the most relevant 1–2 pages." });
    score -= 8;
  }

  const missing = [];
  Object.entries(SECTION_KEYWORDS).forEach(([section, keywords]) => {
    const found = keywords.some((k) => lower.includes(k));
    if (!found) missing.push(section);
  });
  missing.forEach((m) => {
    mistakes.push({ severity: "critical", problem: `No clear "${m}" section detected.`, fix: `Add a clearly labeled "${m}" section.` });
    score -= 12;
  });

  let weakHits = 0;
  WEAK_WORDS.forEach((w) => { if (lower.includes(w)) weakHits++; });
  if (weakHits > 0) {
    mistakes.push({ severity: "moderate", problem: `Found ${weakHits} weak/passive phrase(s).`, fix: `Replace with strong verbs: ${STRONG_VERBS.slice(0, 5).join(", ")}.` });
    score -= Math.min(weakHits * 4, 16);
  }

  const metricMatches = text.match(/\d+%|\$\d|\d+\s?(million|thousand|k\b)/gi);
  if (!metricMatches || metricMatches.length === 0) {
    mistakes.push({ severity: "moderate", problem: "No measurable achievements found.", fix: 'Add metrics like "Reduced reconciliation time by 30%".' });
    score -= 10;
  }

  let strongHits = 0;
  STRONG_VERBS.forEach((v) => { if (lower.includes(v)) strongHits++; });
  if (strongHits < 2) {
    mistakes.push({ severity: "minor", problem: "Few strong action verbs detected.", fix: "Start bullets with strong verbs (Led, Built, Increased, Reduced)." });
    score -= 6;
  }

  const bulletLike = lines.filter((l) => /^[\-\*•]|^\d+\./.test(l.trim())).length;
  if (bulletLike < 3 && lines.length > 8) {
    mistakes.push({ severity: "minor", problem: "Experience doesn't use bullet points.", fix: "Use short bullet points instead of paragraphs." });
    score -= 6;
  }

  const hasEmail = /[\w.+-]+@[\w-]+\.[\w.-]+/.test(text);
  const hasPhone = /(\+?\d[\d\s\-()]{7,})/.test(text);
  if (!hasEmail) {
    mistakes.push({ severity: "critical", problem: "No valid email address detected.", fix: "Add a professional email address near the top." });
    score -= 10;
  }
  if (!hasPhone) {
    mistakes.push({ severity: "moderate", problem: "No phone number detected.", fix: "Add a phone number with country code." });
    score -= 6;
  }

  const sentences = text.split(/[.!?]/).filter((s) => s.trim().length > 0);
  const longSentences = sentences.filter((s) => s.trim().split(/\s+/).length > 35).length;
  if (longSentences > 2) {
    mistakes.push({ severity: "minor", problem: `${longSentences} very long sentence(s) found.`, fix: "Break long sentences into shorter statements." });
    score -= 5;
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  const strengths = [];
  if (hasEmail && hasPhone) strengths.push("Contact info is complete");
  if (metricMatches && metricMatches.length > 0) strengths.push("Includes measurable achievements");
  if (strongHits >= 3) strengths.push("Good use of strong action verbs");
  if (bulletLike >= 3) strengths.push("Well-structured with bullet points");
  if (wordCount >= 150 && wordCount <= 1000) strengths.push("Good overall length");
  if (strengths.length === 0) strengths.push("CV has been submitted for review — see fixes below");

  return {
    score,
    mistakes: mistakes.sort((a, b) => ({ critical: 0, moderate: 1, minor: 2 }[a.severity] - { critical: 0, moderate: 1, minor: 2 }[b.severity])),
    strengths,
    wordCount,
    missing,
  };
}

app.post("/api/check-cv", (req, res) => {
  const { cvText } = req.body || {};
  if (!cvText || cvText.trim().length < 30) {
    return res.status(400).json({ error: "CV text is missing or too short." });
  }
  return res.status(200).json(analyzeCV(cvText));
});

// ══════════════════════════════════════════════════════════════════════════
// SERVE THE BUILT FRONTEND
// ══════════════════════════════════════════════════════════════════════════
app.use(express.static(path.join(__dirname, "dist")));
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "dist", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
