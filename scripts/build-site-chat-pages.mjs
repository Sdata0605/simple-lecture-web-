#!/usr/bin/env node
// Extracts short copy from static pages in src/pages into supabase/functions/site-chat/pages.json.
// The site-chat edge function cannot read src/, so it indexes this JSON file (action "reindex").
// Re-run after changing page copy:  node scripts/build-site-chat-pages.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const PAGES = [
  { file: "AboutUs.tsx", title: "About SimpleLecture", url: "/about/" },
  { file: "HowItWorks.tsx", title: "How SimpleLecture works", url: "/how-it-works/" },
  { file: "Support.tsx", title: "Support and help", url: "/support/" },
  { file: "ContactUs.tsx", title: "Contact SimpleLecture", url: "/contact/" },
  { file: "Programs.tsx", title: "Programs and courses", url: "/programs/" },
  { file: "TermsAndConditions.tsx", title: "Terms and conditions", url: "/terms/" },
  { file: "PrivacyPolicy.tsx", title: "Privacy policy", url: "/privacy/" },
];
const MAX_CHARS = 5000;

function extract(src) {
  const out = [];
  const seen = new Set();
  const add = (s) => {
    const t = s.replace(/\{[^}]*\}/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
    if (t.length < 25 || !/\s/.test(t) || !/[a-z]/.test(t)) return;
    if (/^(import|export|const|return|className)\b/.test(t)) return;
    if (/[;=]|=>|&&|\?\.|\|\||\b(useState|useRef|setTimeout|toast|e\.|React\.)/.test(t)) return; // code, not copy
    if (/^[^A-Z"(0-9]/.test(t) && !/[.!?]$/.test(t)) return; // fragments that start mid-expression
    if (/\b(bg|text|flex|grid|px|py|rounded|hover|md|lg)-[\w/]+/.test(t) && !/[.!?]/.test(t)) return; // tailwind classes
    if (seen.has(t)) return;
    seen.add(t);
    out.push(t);
  };
  // JSX text between tags
  for (const m of src.matchAll(/>([^<>{}]*[A-Za-z][^<>]*)</g)) add(m[1]);
  // String literals (titles, bodies, FAQ answers)
  for (const m of src.matchAll(/"([^"\n]{25,})"|'([^'\n]{25,})'|`([^`$]{25,})`/g)) add(m[1] || m[2] || m[3]);
  return out;
}

const pages = [];
for (const p of PAGES) {
  let src;
  try {
    src = readFileSync(join(root, "src", "pages", p.file), "utf8");
  } catch {
    console.warn("skip (missing):", p.file);
    continue;
  }
  let text = extract(src).join("\n");
  if (text.length > MAX_CHARS) text = text.slice(0, MAX_CHARS);
  if (text.length < 50) continue;
  pages.push({ id: p.file.replace(/\.tsx$/, ""), title: p.title, url: p.url, text });
}

const outFile = join(root, "supabase", "functions", "site-chat", "pages.json");
writeFileSync(outFile, JSON.stringify(pages, null, 1) + "\n");
console.log(`wrote ${pages.length} pages to ${outFile}`);
