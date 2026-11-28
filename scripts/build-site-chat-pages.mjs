#!/usr/bin/env node
// Extracts user-facing copy from static pages / components in src/ (plus the SEO landing pages in
// src/lib/seo/landingPages.ts) into supabase/functions/site-chat/pages.json.
// The site-chat edge function cannot read src/, so it indexes this JSON file (action "reindex"),
// together with courses, subjects, blog posts and support FAQs read from the database.
// Re-run after changing page copy:  node scripts/build-site-chat-pages.mjs   (Node 22.6+ for the .ts import)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// Facts confirmed by the site owner (2026-11-28) that the page copy alone does not state clearly.
// They are indexed first and override anything vaguer elsewhere.
const FACTS = [
  {
    id: "fact-course-language", title: "Course lesson language (Karnataka SSLC and all courses)", url: "/course/class-10-sslc-karnataka/",
    text: [
      "Language of course lessons: SimpleLecture course lessons are in English.",
      "The Class 10 (SSLC - Karnataka) course is taught in English. Course lessons are NOT provided in Kannada; there are no Kannada lessons in the SSLC Karnataka course.",
      "Question: Does the Class 10 SSLC Karnataka course include Kannada? Answer: No. The course lessons are in English only; Kannada lessons are not provided.",
      "The Kannada page at /kn/sslc-karnataka/ only describes the same course in Kannada; it does not mean the lessons are in Kannada.",
    ].join("\n"),
  },
  {
    id: "fact-ask-ai", title: "What Ask SimpleLecture AI (this website chatbot) can answer", url: "/ask-ai/",
    text: [
      "Ask SimpleLecture AI, at /ask-ai/, answers questions about the SimpleLecture website: its courses, subjects, prices (incl. GST) and live offers, how to enrol, the free preview, and how each page of the site works.",
      "It is not an account or technical-support bot. For account, login, payment problems or technical issues, use the Support page (/support/) or the Contact page (/contact/).",
      "It does not answer general knowledge, homework or subject questions. Inside an enrolled course, the AI Teacher (Ask AI in the course) helps with study doubts.",
      "Visitors can ask up to 100 questions a day.",
    ].join("\n"),
  },
  {
    id: "fact-free-preview", title: "What the free preview includes", url: "/programs/",
    text: [
      "Free preview: some chapters of a course can be opened free before buying, from the course's preview page (/course/<course-slug>/preview/).",
      "Which chapters are free is set per subject by the SimpleLecture admin, so it can differ between subjects and courses.",
      "For free-preview chapters, the lectures, PYQs (previous year questions) and topic notes are open.",
      "A course can also allow a small number of free AI teacher questions and free doubt questions during the preview.",
      "All other (locked) content needs a purchase of the course: tapping a locked chapter shows \"Purchase required\".",
    ].join("\n"),
  },
];

// One entry per page; several source files may feed one page (page shell + the components it shows).
// `desc` says what the page does (from the route and the page's own labels); the extracted copy follows.
const PAGES = [
  {
    id: "Home", title: "SimpleLecture home page and FAQ", url: "/",
    desc: "The home page (/) shows the hero, live offers, explore programs, bestselling and popular courses, the AI Teacher promo, testimonials and the homepage FAQ.",
    files: ["components/HomepageFAQSection.tsx", "components/Hero.tsx", "components/AISearchContentSection.tsx", "components/TrustCredibilitySection.tsx"],
  },
  {
    id: "CoursePage", title: "Course page", url: "/programs/",
    desc: "Each course has a page at /course/<course-slug>/ with its price (incl. GST), live offer, subjects, duration, what is included, the free preview card, FAQs and the Enroll Now button. Coming-soon courses show a Notify me button instead.",
    files: ["pages/ProgramDetail.tsx", "components/course/CourseBelowFold.tsx"],
  },
  {
    id: "SubjectPage", title: "Subject page", url: "/programs/",
    desc: "Each subject has a page at /subject/<subject-slug>/ describing the subject and the courses it belongs to.",
    files: ["pages/SubjectDetail.tsx"],
  },
  {
    id: "ExploreByGoal", title: "Explore by goal", url: "/programs/",
    desc: "Explore by goal pages (/explore/<goal>/) group courses by exam goal.",
    files: ["pages/ExploreByGoal.tsx"],
  },
  {
    id: "Learning", title: "Learning page (inside a course) and its tabs", url: "/my-courses/",
    desc: [
      "After enrolling (or in the free preview), the course opens on the learning page (/learning/<course>/...). Tabs on the learning page:",
      "Classes (video lectures); Notes (read topic notes); Important Notes (generated revision notes); AI (ask a question, get slides); AI Teacher (Ask AI, talk to your teacher); Questions (browse Q&A); Solutions (watch answers); Assignments (view your tasks); DPP (Daily Practice Problems); Results; Doubts (ask lecture doubts); PYQ's (previous year questions).",
    ].join("\n"),
    files: ["components/learning/DoubtsTab.tsx", "components/learning/DPPTab.tsx", "components/learning/NotesViewer.tsx"],
  },
  {
    id: "Blog", title: "Blog", url: "/blog/",
    desc: "The blog (/blog/) lists articles with study tips, exam strategies and course guides; each article opens at /blog/<slug>/.",
    files: ["pages/BlogListing.tsx", "pages/BlogPost.tsx"],
  },
  {
    id: "Cart", title: "Cart", url: "/cart/",
    desc: "The cart (/cart/) lists the programs you selected so you can review them and continue to checkout.",
    files: ["pages/Cart.tsx"],
  },
  {
    id: "Checkout", title: "Checkout and payments", url: "/checkout/",
    desc: "Checkout (/checkout/) shows the order summary with GST and any promo code discount, then takes the online payment. After payment you land on Payment successful or Payment not completed.",
    files: ["pages/Checkout.tsx", "pages/PaymentSuccess.tsx", "pages/PaymentFailed.tsx"],
  },
  {
    id: "Auth", title: "Login and sign up", url: "/auth/",
    desc: "Login and sign up are at /auth/. You can continue with phone OTP or email OTP; sign up asks for your full name and phone number. Forgot password is at /forgot-password/.",
    files: ["pages/Auth.tsx", "pages/ForgotPassword.tsx"],
  },
  {
    id: "Dashboard", title: "Student dashboard and My Courses", url: "/dashboard/",
    desc: "After logging in, the dashboard (/dashboard/) is your learning dashboard, and My Courses (/my-courses/) lists your enrolled courses so you can continue learning. Other student pages: My Tests (/my-tests/), My Notes (/my-notes/), Timetable (/timetable/), My Rewards (/my-rewards/), Live classes (/live/) and Recordings (/recordings/).",
    files: ["pages/Dashboard.tsx", "pages/MyCourses.tsx", "pages/MyTests.tsx", "pages/MyRewards.tsx"],
  },
  {
    id: "Forum", title: "Student forum", url: "/forum/",
    desc: "The forum (/forum/) is the SimpleLecture student community: ask questions, share knowledge, get AI-assisted answers and connect with other students.",
    files: ["pages/Forum.tsx"],
  },
  { id: "AboutUs", title: "About SimpleLecture", url: "/about/", files: ["pages/AboutUs.tsx"] },
  { id: "HowItWorks", title: "How SimpleLecture works", url: "/how-it-works/", files: ["pages/HowItWorks.tsx"] },
  { id: "Support", title: "Support and help", url: "/support/", files: ["pages/Support.tsx"] },
  { id: "ContactUs", title: "Contact SimpleLecture", url: "/contact/", files: ["pages/ContactUs.tsx"] },
  { id: "Programs", title: "Programs and courses", url: "/programs/", files: ["pages/Programs.tsx"] },
  { id: "Enroll", title: "How to enrol and pay for a course", url: "/programs/", files: ["pages/Enroll.tsx", "pages/Checkout.tsx", "pages/PaymentFailed.tsx"] },
  { id: "TermsAndConditions", title: "Terms and conditions (incl. payments and refunds)", url: "/terms/", files: ["pages/TermsAndConditions.tsx"] },
  { id: "PrivacyPolicy", title: "Privacy policy", url: "/privacy/", files: ["pages/PrivacyPolicy.tsx"] },
  { id: "AskAI", title: "Ask SimpleLecture AI (website help chatbot)", url: "/ask-ai/", files: ["pages/AskAI.tsx"] },
  {
    id: "AITeacher", title: "AI Teacher (Ask AI inside courses)", url: "/aiteacher/",
    files: ["components/aiteacher/AITeacherPromo.tsx", "components/aiteacher/AITeacherShowcase.tsx", "components/aiteacher/AITeacherGuideModal.tsx", "components/course/CourseAIContentSection.tsx"],
  },
  { id: "FreePreview", title: "Free preview of a course", url: "/programs/", files: ["components/course/FreePreviewCard.tsx", "components/course/PurchaseRequiredDialog.tsx", "components/course/QuotaExhaustedDialog.tsx"] },
  { id: "NotifyMe", title: "Notify me for coming-soon courses", url: "/programs/", desc: "Coming-soon courses show a Notify me button instead of Enroll Now. You log in, confirm, and SimpleLecture sends one email to your account email address when the course opens for enrollment.", files: ["components/course/NotifyMeButton.tsx"] },
  { id: "PYQ", title: "Previous year question papers (PYQs)", url: "/programs/", files: ["components/learning/PYQsStudentTab.tsx", "components/learning/PreviousYearPapers.tsx"] },
  { id: "Notes", title: "My Notes", url: "/my-notes/", files: ["pages/MyNotesCourses.tsx", "pages/MyNotesSubjects.tsx", "pages/MyNotesChapters.tsx"] },
  { id: "SslcKarnatakaKn", title: "Karnataka SSLC page in Kannada", url: "/kn/sslc-karnataka/", desc: "The page /kn/sslc-karnataka/ is the Class 10 (SSLC - Karnataka) course page written in Kannada, with the same price, offer and subjects as the English course page /course/class-10-sslc-karnataka/.", files: ["pages/kn/SslcKarnatakaKn.tsx"] },
  { id: "Educators", title: "Our AI teachers (Educators page)", url: "/educators/", files: ["pages/Educators.tsx"] },
  { id: "PercentageCalculator", title: "Percentage calculator tool", url: "/tools/percentage-calculator/", files: ["pages/tools/PercentageCalculator.tsx"] },
  { id: "CourseTrust", title: "Why students trust SimpleLecture courses", url: "/programs/", files: ["components/course/CourseTrustSection.tsx"] },
];
const MAX_CHARS = 20000;

function extract(src) {
  const out = [];
  const seen = new Set();
  const add = (s, min = 25) => {
    const t = s.replace(/\{[^}]*\}/g, " ").replace(/&nbsp;/g, " ").replace(/&apos;/g, "'").replace(/\s+/g, " ").trim();
    if (t.length < min || !/\s/.test(t) || !/[a-zಀ-೿]/.test(t)) return;
    if (/^(import|export|const|return|className)\b/.test(t)) return;
    if (/[;=]|=>|&&|\?\.|\|\||\b(useState|useRef|setTimeout|toast|e\.|React\.)/.test(t)) return; // code, not copy
    if (/^[^A-Z"(0-9ಀ-೿₹]/.test(t) && !/[.!?]$/.test(t)) return; // fragments that start mid-expression
    if (/\b(bg|text|flex|grid|px|py|rounded|hover|md|lg|border|shadow|from|to|via)-[\w/[\].]+/.test(t) && !/[.!?]/.test(t)) return; // tailwind classes
    if (/^[\w/.@-]+$/.test(t) || /^(https?:|\/)/.test(t)) return; // paths, urls
    if (seen.has(t)) return;
    seen.add(t);
    out.push(t);
  };
  for (const m of src.matchAll(/href="mailto:([^"]+)"/g)) add(`Email: ${m[1]}`, 5);
  for (const m of src.matchAll(/href="tel:([^"]+)"/g)) add(`Phone: ${m[1]}`, 5);
  // JSX text between tags (short headings allowed)
  for (const m of src.matchAll(/>([^<>{}]*[A-Za-zಀ-೿][^<>]*)</g)) add(m[1], 12);
  // String literals (titles, bodies, FAQ answers)
  // (one pass per quote type, so an apostrophe in "don't" cannot shift the pairing of double quotes)
  for (const re of [/"([^"\n]{25,})"/g, /'([^'\n]{25,})'/g, /`([^`$]{25,})`/g]) for (const m of src.matchAll(re)) add(m[1]);
  return out;
}

const pages = [...FACTS];
for (const p of PAGES) {
  const parts = p.desc ? [p.desc] : [];
  for (const f of p.files) {
    try {
      parts.push(...extract(readFileSync(join(root, "src", f), "utf8")));
    } catch {
      console.warn("skip (missing):", f);
    }
  }
  let text = [...new Set(parts)].join("\n");
  if (text.length > MAX_CHARS) text = text.slice(0, MAX_CHARS);
  if (text.length < 50) continue;
  pages.push({ id: p.id, title: p.title, url: p.url, text });
}

// SEO landing pages (/learn/<slug>/): structured copy, no regex needed.
const { LANDING_PAGES } = await import(pathToFileURL(join(root, "src", "lib", "seo", "landingPages.ts")).href);
for (const l of LANDING_PAGES) {
  const text = [
    l.h1, l.description, l.heroSubtitle, l.intro,
    ...l.features.map((f) => `${f.title}: ${f.body}`),
    ...l.whyUs,
    ...l.faqs.map((f) => `Q: ${f.q}\nA: ${f.a}`),
  ].filter(Boolean).join("\n");
  pages.push({ id: `learn-${l.slug}`, title: l.h1, url: `/learn/${l.slug}/`, text });
}

const outFile = join(root, "supabase", "functions", "site-chat", "pages.json");
writeFileSync(outFile, JSON.stringify(pages, null, 1) + "\n");
console.log(`wrote ${pages.length} pages (${pages.reduce((a, p) => a + p.text.length, 0)} chars) to ${outFile}`);
for (const p of pages) console.log(`  ${p.id}: ${p.text.length}`);
