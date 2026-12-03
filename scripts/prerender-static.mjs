#!/usr/bin/env node
/**
 * Build-time static-route prerenderer.
 *
 * Why this exists:
 *   Vite emits a single `dist/index.html` with a generic <title> and meta tags.
 *   When a crawler (or social-share preview) fetches `/programs`, `/blog`,
 *   `/about`, etc., it gets that generic HTML — same title, same description —
 *   and the per-page meta only fills in *after* React runs. Many crawlers and
 *   social previews don't run JS, so they index every URL identically.
 *
 * What it does:
 *   For each static route below, this script:
 *     1. Creates `dist/<route>/index.html` from the base shell.
 *     2. Rewrites <title>, the meta description / OG / Twitter
 *        tags, the canonical link, and injects a JSON-LD block.
 *     3. Drops a small <noscript> body fallback so crawlers without JS still
 *        see a meaningful H1 + paragraph.
 *
 *   Apache's RewriteCond in public/.htaccess will serve these prerendered
 *   files in preference to the SPA shell. Real users still get the SPA — it
 *   hydrates on top of the prerendered HTML, so the experience is unchanged.
 *
 * Why no browser:
 *   Static routes have static meta. We don't need to spin up Chromium and
 *   render React just to inject six known strings into the head. Pure Node +
 *   string rewriting keeps the dep tree tiny and the build fast.
 *
 * For dynamic routes (/course/:slug, /blog/:slug, /subject/:slug,
 * /explore/:slug) we rely on Googlebot's and Bingbot's JS execution — both
 * search engines have run JS since 2019, and Phase 1 of the SEO work already
 * ensured every page sets a proper canonical, title, description, and JSON-LD
 * via react-helmet-async.
 */

import { readFile, writeFile, mkdir, copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const DIST = join(ROOT, "dist");
const SHELL_PATH = join(DIST, "index.html");

const SITE_URL = "https://simplelecture.com";
const SITE_NAME = "SimpleLecture";
const DEFAULT_OG = `${SITE_URL}/og-default.png`;

// Supabase REST — used at build time to enumerate dynamic routes. Anon key is
// publishable (also shipped in the client bundle), so embedding it here is safe.
const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL || "https://oxwhqvsoelqqsblmqkxx.supabase.co";
const SUPABASE_ANON =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im94d2hxdnNvZWxxcXNibG1xa3h4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk1MTU4NTgsImV4cCI6MjA3NTA5MTg1OH0.nZbWSb9AQK5uGAQmc7zXAceTHm9GRQJvqkg4-LNo_DM";

/** Supabase fetch failures collected during dynamic route enumeration. */
const fetchErrors = [];

async function sbFetch(path) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` },
  });
  if (!res.ok) throw new Error(`Supabase ${path} → ${res.status}`);
  return res.json();
}

function truncate(str, n = 155) {
  if (!str) return "";
  const clean = String(str).replace(/[#*_`>\n\r]+/g, " ").replace(/\s+/g, " ").trim();
  return clean.length <= n ? clean : clean.slice(0, n - 1).replace(/\s+\S*$/, "") + "…";
}

// ─── Routes to prerender ─────────────────────────────────────────────────
// Each entry produces dist/<path>/index.html (path "/" → dist/index.html
// is overwritten in place). Keep entries short and deterministic.

/**
 * @typedef {{
 *   path: string,
 *   title: string,
 *   description: string,
 *   robots?: string,
 *   ogImage?: string,
 *   ogType?: "website" | "article",
 *   h1: string,
 *   h2s?: string[],
 *   lead: string,
 *   jsonLd?: object[],
 * }} StaticRoute
 */

/** @type {StaticRoute[]} */
const ROUTES = [
  {
    path: "/",
    title: "AI Learning for Board & Entrance Exams",
    description:
      "India's AI-powered learning platform with AI tutors. Live classes, recorded lectures, mock tests & 24/7 AI doubt solver for NEET, JEE, CBSE, SSLC & PUC.",
    h1: "AI Learning for Board & Entrance Exams",
    h2s: [
      "Explore Our Top Programs",
      "Most Popular Courses",
      "Bestsellers Chosen by Our Students",
      "Top Courses",
      "Our Expert AI Teachers",
      "Affordable per-course pricing",
      "What Our Students Say",
      "Frequently Asked Questions",
    ],
    lead:
      "AI-powered learning platform for SSLC, PUC, NEET, JEE and skill development. 24/7 AI tutors, mastery-based learning, affordable per-course prices.",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: SITE_NAME,
        url: SITE_URL,
        logo: `${SITE_URL}/logo.png`,
        description:
          "AI-powered learning platform for board exams, entrance tests, and skill development. Affordable per-course prices.",
        foundingDate: "2024",
        areaServed: "IN",
        legalName: "Krupa Knowledge Store Pvt Ltd (OPC)",
        telephone: "+919900065021",
        email: "contact@simplelecture.com",
        taxID: "29AAFCK7824C1ZH",
        sameAs: [
          "https://www.facebook.com/profile.php?id=61588319520885",
          "https://www.youtube.com/@simplelecture",
          "https://www.instagram.com/simplelecture_1/",
        ],
        address: {
          "@type": "PostalAddress",
          streetAddress: "#201 RJ Manor, 1st Block, Koramangala",
          addressLocality: "Bangalore",
          addressRegion: "Karnataka",
          postalCode: "560034",
          addressCountry: "IN",
        },
      },
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: SITE_NAME,
        url: SITE_URL,
        potentialAction: {
          "@type": "SearchAction",
          target: `${SITE_URL}/programs?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    ],
  },
  {
    path: "/programs",
    title: "All Programs",
    description:
      "Explore all SimpleLecture programs — SSLC, PUC, NEET, JEE, and skill courses with 24/7 AI tutors. Find the right course for your goal.",
    h1: "All Programs",
    h2s: ["Browse by Category"],
    lead:
      "Browse every SimpleLecture program in one place — board exams, entrance preparation, and skill courses, each with 24/7 AI tutors.",
  },
  {
    // Mirrors Programs.tsx for categories cbse > cbse-10th (no DB meta/description set,
    // so the page falls back to the generic "Explore … courses" text).
    path: "/programs/cbse/cbse-10th",
    title: "CBSE 10TH Online Courses",
    description:
      "Explore CBSE 10TH courses at SimpleLecture. Comprehensive preparation and expert guidance.",
    keywords: "CBSE, CBSE 10TH, online courses, SimpleLecture",
    h1: "CBSE 10TH",
    lead:
      "Explore CBSE 10TH courses at SimpleLecture. Comprehensive preparation and expert guidance.",
  },
  {
    // Mirrors Programs.tsx for category board-exams-sslc > karnataka-sslc (the URL uses
    // the level-3 slug as its second segment, which Programs.tsx also resolves).
    path: "/programs/board-exams-sslc/karnataka-sslc",
    title: "Karnataka SSLC Online Courses",
    description:
      "Karnataka Secondary School Leaving Certificate exam preparation",
    keywords: "Board Exams (SSLC), Karnataka SSLC, online courses, SimpleLecture",
    h1: "Karnataka SSLC",
    lead: "Karnataka Secondary School Leaving Certificate exam preparation",
  },
  {
    path: "/tools/percentage-calculator",
    title: "Percentage Calculator for SSLC, PUC & CBSE",
    description:
      "Free exam marks percentage calculator for SSLC, PUC and CBSE results. Add subject marks to get your total, percentage and a simple grade band instantly.",
    h1: "Percentage Calculator",
    h2s: ["Frequently asked questions"],
    lead:
      "Free exam marks percentage calculator for SSLC, PUC and CBSE results. Add subject marks to get your total, percentage and a simple grade band instantly.",
  },
  {
    path: "/blog",
    title: "Blog – Educational Insights & Study Tips",
    description:
      "Expert educational insights, study tips, exam strategies and course guides. Stay updated with SimpleLecture's latest learning resources.",
    h1: "SimpleLecture Blog",
    lead:
      "Study tips, exam strategies, and course guides from the SimpleLecture team.",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Blog",
        name: "SimpleLecture Blog",
        url: `${SITE_URL}/blog/`,
      },
    ],
  },
  {
    path: "/about",
    title: "About Us",
    description:
      "Learn about SimpleLecture — India's AI-powered learning platform helping students score 90+ in board and entrance exams.",
    h1: "About SimpleLecture",
    lead:
      "We build AI tutors that help students master board exams, NEET, JEE and skill subjects — affordably and at scale.",
  },
  {
    path: "/contact",
    title: "Contact Us",
    description:
      "Get in touch with the SimpleLecture team. Call +91 99000 65021 or email contact@simplelecture.com.",
    h1: "Contact SimpleLecture",
    lead:
      "Reach our team for course questions, support, or partnership enquiries.",
  },
  {
    path: "/support",
    title: "Support",
    description:
      "Find answers to common questions or open a ticket with the SimpleLecture support team.",
    h1: "Support",
    lead:
      "Browse our help articles or open a support ticket — we usually respond within a few hours.",
  },
  {
    path: "/terms",
    title: "Terms and Conditions",
    description:
      "SimpleLecture's terms of service governing use of the platform, courses and AI tutors.",
    h1: "Terms and Conditions",
    lead: "The agreement between SimpleLecture and our users.",
  },
  {
    path: "/privacy",
    title: "Privacy Policy",
    description:
      "How SimpleLecture collects, uses, and protects your personal data.",
    h1: "Privacy Policy",
    lead:
      "How we handle student data, account information, and analytics across the platform.",
  },
  {
    path: "/forum",
    title: "Community Forum",
    description:
      "Ask questions, share notes, and get help from fellow students in the SimpleLecture community forum.",
    robots: "noindex, nofollow",
    h1: "SimpleLecture Forum",
    lead:
      "A community for SimpleLecture students — ask doubts, share notes, and learn together.",
  },
  {
    path: "/how-it-works",
    title: "How It Works",
    description:
      "See how SimpleLecture works: pick your course, enroll in minutes, learn with AI lectures and clear doubts instantly with an AI tutor.",
    h1: "How SimpleLecture Works",
    lead:
      "Pick your course, enroll in minutes, learn with chapter-wise AI lectures and get your doubts cleared instantly.",
  },
  {
    path: "/pricing",
    title: "Pricing: Course Fees incl. GST",
    description:
      "See SimpleLecture course fees with GST shown: base price, 18% GST and total for every course, with coming-soon courses listed.",
    h1: "Pricing",
    lead:
      "Transparent prices for every SimpleLecture course. All course prices include 18% GST.",
  },
  {
    path: "/invention-disclosure",
    title: "Invention Disclosure",
    description:
      "SimpleLecture invention disclosure information for the platform's AI teaching technology.",
    h1: "Invention Disclosure",
    lead: "Information about the technology behind the SimpleLecture AI teaching platform.",
  },
  {
    path: "/reels",
    title: "Learning Reels",
    description:
      "Short, bite-sized learning reels from SimpleLecture covering board and entrance exam topics.",
    h1: "Learning Reels",
    lead: "Short bite-sized lessons for board and entrance exam preparation.",
  },
  {
    path: "/v3-trial",
    title: "AI Teacher Trial",
    description:
      "Try a SimpleLecture AI teacher lesson for free before you enroll in a course.",
    h1: "AI Teacher Trial",
    lead: "Try a SimpleLecture AI teacher lesson before you enroll.",
  },
  {
    path: "/v4-player",
    title: "AI Lecture Player",
    description:
      "Watch SimpleLecture AI lectures with interactive player controls, chapter navigation and doubt support.",
    h1: "AI Lecture Player",
    lead: "Watch AI-powered lectures with interactive controls on SimpleLecture.",
  },
  {
    path: "/v5-player",
    title: "AI Lecture Player",
    description:
      "Watch SimpleLecture AI lectures with interactive player controls, chapter navigation and doubt support.",
    h1: "AI Lecture Player",
    lead: "Watch AI-powered lectures with interactive controls on SimpleLecture.",
  },
  {
    path: "/aiteacher",
    title: "Personal AI Teacher",
    description:
      "Get a personal AI teacher on SimpleLecture for board and entrance exams. Ask doubts 24/7 and learn at your own pace.",
    h1: "Your Personal AI Teacher",
    lead: "A personal AI teacher for board and entrance exams, available 24/7.",
  },
];

// ─── HTML rewriting helpers ──────────────────────────────────────────────

const escAttr = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const escHtml = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Routes whose page component always renders <SEOHead canonicalUrl=…> (and
 * therefore a Helmet canonical). Keep in sync with the SEOHead usages in src/pages.
 * Routes NOT listed here (/reels, /v3-trial, /v4-player, /v5-player, /aiteacher)
 * have no Helmet canonical and must keep their plain static canonical.
 */
const HELMET_CANONICAL_PATHS = new Set([
  "/",
  "/programs",
  "/blog",
  "/about",
  "/contact",
  "/support",
  "/terms",
  "/privacy",
  "/forum",
  "/how-it-works",
  "/pricing",
  "/invention-disclosure",
  "/programs/cbse/cbse-10th",
  "/programs/board-exams-sslc/karnataka-sslc",
  "/tools/percentage-calculator",
]);
const HELMET_CANONICAL_PREFIXES = ["/course/", "/subject/", "/blog/", "/explore/", "/learn/"];

function setsHelmetCanonical(path) {
  return (
    HELMET_CANONICAL_PATHS.has(path) ||
    HELMET_CANONICAL_PREFIXES.some((prefix) => path.startsWith(prefix))
  );
}

/**
 * Replace the head of dist/index.html with route-specific meta. We do this by
 * string operations on known patterns rather than a real HTML parser — Vite's
 * output is stable enough that a few regexes are reliable, and we don't need
 * a 2 MB parser dep just for this.
 */
function rewriteShell(shell, route) {
  // Every page URL ends with "/" except the homepage (Apache redirects folder URLs
  // without the slash). Keep in sync with src/lib/seo/canonical.ts.
  const canonical = route.path === "/" ? SITE_URL + "/" : SITE_URL + route.path.replace(/\/+$/, "") + "/";
  // Same rule as SEOHead.tsx: only add the brand when the title does not already end with it
  // (DB seo_title values such as the SSLC course title already include "| SimpleLecture").
  const title = /SimpleLecture\s*$/.test(route.title) ? route.title : `${route.title} | ${SITE_NAME}`;
  const ogType = route.ogType ?? "website";
  const ogImage = route.ogImage ?? DEFAULT_OG;

  let html = shell;
  // Pages whose SEOHead (react-helmet-async) renders these tags. Helmet only
  // replaces existing tags that carry data-rh; any other copy stays and the
  // page ends up with two descriptions / two og:title tags after JS runs.
  const helmet = setsHelmetCanonical(route.path);

  // <title>…</title>
  html = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escHtml(title)}</title>`
  );

  // meta name="description"
  html = replaceMeta(html, "name", "description", route.description, helmet);
  // canonical link. Pages whose SEOHead always renders a canonical get
  // data-rh: react-helmet-async then replaces this tag with its own canonical
  // instead of adding a second one. Pages without a SEOHead canonical keep the
  // plain tag, because Helmet would otherwise strip any data-rh tag it does not
  // manage and leave the page with no canonical at all.
  html = html.replace(
    /<link\s+rel="canonical"[^>]*>/i,
    `<link rel="canonical" href="${escAttr(canonical)}"${helmet ? ' data-rh="true"' : ""} />`
  );

  // robots / googlebot. The shell's robots tag carries data-rh so react-helmet-async
  // replaces it at runtime; keep that marker on the prerendered tag too.
  if (route.robots) {
    html = html.replace(/<meta\s+name="robots"[^>]*>/i, `<meta name="robots" content="${escAttr(route.robots)}" data-rh="true" />`);
    html = html.replace(/<meta\s+name="googlebot"[^>]*>\s*/gi, "");
    html = html.replace(/<\/head>/i, `    <meta name="googlebot" content="${escAttr(route.robots)}" data-rh="true" />\n  </head>`);
  }

  // OG tags
  html = replaceMeta(html, "property", "og:title", title, helmet);
  html = replaceMeta(html, "property", "og:description", route.description, helmet);
  html = replaceMeta(html, "property", "og:type", ogType, helmet);
  html = replaceMeta(html, "property", "og:url", canonical, helmet);
  html = replaceMeta(html, "property", "og:image", ogImage, helmet);

  // Twitter tags
  html = replaceMeta(html, "name", "twitter:title", title, helmet);
  html = replaceMeta(html, "name", "twitter:description", route.description, helmet);
  html = replaceMeta(html, "name", "twitter:image", ogImage, helmet);

  // Append JSON-LD just before </head>. We drop any existing JSON-LD block
  // first so duplicates don't appear (Vite's index.html ships one for the
  // homepage by default).
  if (route.jsonLd && route.jsonLd.length) {
    html = html.replace(
      /<script[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi,
      ""
    );
    const scripts = route.jsonLd
      .map(
        (obj) =>
          `<script type="application/ld+json">${JSON.stringify(obj).replace(
            /<\/script/gi,
            "<\\/script"
          )}</script>`
      )
      .join("\n    ");
    html = html.replace(/<\/head>/i, `    ${scripts}\n  </head>`);
  }

  // <noscript> H1 + paragraph fallback inside #root. Replaces the loading
  // spinner shell so crawlers without JS still see meaningful content.
  const h2Html = (route.h2s || []).map((h) => `\n          <h2>${escHtml(h)}</h2>`).join("");
  const fallback = `
      <noscript>
        <article style="max-width:760px;margin:2rem auto;padding:1rem;font-family:system-ui,sans-serif;">
          <h1>${escHtml(route.h1)}</h1>
          <p>${escHtml(route.lead)}</p>${h2Html}
          <p><a href="${escAttr(canonical)}">Open SimpleLecture →</a></p>
        </article>
      </noscript>
      <div data-seo-fallback="1" style="position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden;">
        <p><strong>${escHtml(route.h1)}</strong></p>
        <p>${escHtml(route.lead)}</p>
      </div>`;

  // Insert the fallback just before the closing </div> of #root, but only if
  // it isn't already there (prerender script can run twice safely).
  if (!html.includes('data-seo-fallback="1"')) {
    html = html.replace(/<\/div>\s*<style>/i, `${fallback}\n    </div>\n    <style>`);
  }

  return html;
}

/**
 * Replace (or insert) a single <meta> tag matching attr=key. When `helmet` is
 * true the tag gets data-rh so react-helmet-async replaces it, not duplicates it.
 */
function replaceMeta(html, attr, key, value, helmet = false) {
  const re = new RegExp(
    `<meta\\s+${attr}="${key.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&")}"[^>]*>`,
    "i"
  );
  const tag = `<meta ${attr}="${key}" content="${escAttr(value)}"${helmet ? ' data-rh="true"' : ""} />`;
  if (re.test(html)) return html.replace(re, tag);
  // Not present in shell → insert before </head>.
  return html.replace(/<\/head>/i, `    ${tag}\n  </head>`);
}

// ─── Main ────────────────────────────────────────────────────────────────

async function buildDynamicRoutes() {
  /** @type {StaticRoute[]} */
  const out = [];

  // Courses → /course/:slug
  try {
    const courses = await sbFetch(
      "courses?select=slug,name,short_description,thumbnail_url,seo_title,seo_description,og_title,og_description,og_image_url,seo_canonical_url,price_inr,is_coming_soon&is_active=eq.true&order=sequence_order.asc&limit=2000"
    );
    for (const c of courses) {
      if (!c.slug) continue;
      const baseDesc =
        (c.seo_description && String(c.seo_description).trim()) ||
        c.short_description ||
        `${c.name} — online coaching with live classes, recorded video lectures, AI doubt solver and mock tests on SimpleLecture.`;
      const desc = truncate(baseDesc, 158);
      const title =
        (c.seo_title && String(c.seo_title).trim()) ||
        `${c.name} — Online Coaching & Live Classes`;
      // Same rule as ProgramDetail.tsx: always /course/<slug>. The DB
      // seo_canonical_url override is intentionally ignored.
      const canonical = `${SITE_URL}/course/${c.slug}`;
      const ogImage =
        (c.og_image_url && String(c.og_image_url).trim()) ||
        c.thumbnail_url ||
        undefined;
      out.push({
        path: `/course/${c.slug}`,
        title,
        description: desc,
        ogType: "website",
        ...(ogImage ? { ogImage } : {}),
        canonical,
        h1: `${c.name} — Online Coaching`,
        h2s: ["About this course"],
        lead: truncate(baseDesc, 240),
        jsonLd: [
          {
            "@context": "https://schema.org",
            "@type": "Course",
            name: c.name,
            description: truncate(baseDesc, 300),
            provider: {
              "@type": "EducationalOrganization",
              name: SITE_NAME,
              url: SITE_URL,
            },
            url: canonical,
            ...(ogImage ? { image: ogImage } : {}),
            // Offer only for courses that can be bought now. Price is GST-inclusive (courses.price_inr).
            ...(Number(c.price_inr) > 0 && !c.is_coming_soon
              ? {
                  offers: {
                    "@type": "Offer",
                    price: Math.round(Number(c.price_inr)),
                    priceCurrency: "INR",
                    category: "Paid",
                    availability: "https://schema.org/InStock",
                    url: canonical,
                  },
                }
              : {}),
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
              { "@type": "ListItem", position: 2, name: "Programs", item: `${SITE_URL}/programs` },
              { "@type": "ListItem", position: 3, name: c.name, item: canonical },
            ],
          },
        ],
      });
    }
    console.log(`[prerender] courses: ${courses.length}`);
  } catch (e) {
    console.warn(`[prerender] skipping courses:`, e.message);
    fetchErrors.push(`courses: ${e.message}`);
  }

  // Subjects → /subject/:slug
  try {
    const subjects = await sbFetch(
      "popular_subjects?select=slug,name&limit=2000"
    );
    for (const s of subjects) {
      if (!s.slug) continue;
      const desc = `Learn ${s.name} online with video lectures, chapter-wise notes, MCQ practice and AI doubt solver. Aligned to NEET, JEE & board syllabi.`;
      out.push({
        path: `/subject/${s.slug}`,
        title: `${s.name} Online Classes & Video Lectures`,
        description: truncate(desc, 158),
        h1: `${s.name} Online Classes`,
        lead: desc,
        jsonLd: [
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
              { "@type": "ListItem", position: 2, name: "Subjects", item: `${SITE_URL}/programs` },
              { "@type": "ListItem", position: 3, name: s.name, item: `${SITE_URL}/subject/${s.slug}` },
            ],
          },
        ],
      });
    }
    console.log(`[prerender] subjects: ${subjects.length}`);
  } catch (e) {
    console.warn(`[prerender] skipping subjects:`, e.message);
    fetchErrors.push(`subjects: ${e.message}`);
  }

  // Blog posts → /blog/:slug
  try {
    const posts = await sbFetch(
      "blog_posts?select=slug,title,meta_description,featured_image_url,created_at&status=eq.published&limit=5000"
    );
    const blogListing = ROUTES.find((r) => r.path === "/blog");
    if (blogListing) blogListing.h2s = posts.map((p) => p.title).filter(Boolean);
    for (const p of posts) {
      if (!p.slug) continue;
      const desc = truncate(p.meta_description || p.title, 158);
      out.push({
        path: `/blog/${p.slug}`,
        title: p.title,
        description: desc,
        ogType: "article",
        ogImage: p.featured_image_url || DEFAULT_OG,
        h1: p.title,
        lead: desc,
        jsonLd: [
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: p.title,
            description: desc,
            image: p.featured_image_url || DEFAULT_OG,
            datePublished: p.created_at,
            author: { "@type": "Organization", name: SITE_NAME },
            publisher: {
              "@type": "Organization",
              name: SITE_NAME,
              logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.png` },
            },
            mainEntityOfPage: `${SITE_URL}/blog/${p.slug}`,
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
              { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` },
              { "@type": "ListItem", position: 3, name: p.title, item: `${SITE_URL}/blog/${p.slug}` },
            ],
          },
        ],
      });
    }
    console.log(`[prerender] blog posts: ${posts.length}`);
  } catch (e) {
    console.warn(`[prerender] skipping blog:`, e.message);
    fetchErrors.push(`blog: ${e.message}`);
  }

  // Explore-by-goal → /explore/:slug
  try {
    const goals = await sbFetch(
      "explore_by_goal?select=slug,name,description&is_active=eq.true&limit=200"
    );
    for (const g of goals) {
      if (!g.slug) continue;
      const desc = truncate(g.description || `${g.name} — curated courses, video lectures and mock tests on SimpleLecture.`, 158);
      out.push({
        path: `/explore/${g.slug}`,
        title: `${g.name} — Courses & Preparation`,
        description: desc,
        // RouteNoIndex renders noindex for /explore at runtime; match it in the static HTML.
        robots: "noindex, nofollow",
        h1: g.name,
        lead: desc,
      });
    }
    console.log(`[prerender] explore goals: ${goals.length}`);
  } catch (e) {
    console.warn(`[prerender] skipping explore:`, e.message);
    fetchErrors.push(`explore: ${e.message}`);
  }

  // Programmatic landing pages → /learn/:slug. We parse landingPages.ts with a
  // light regex to avoid loading a TS file at Node runtime. Each LANDING_PAGES
  // entry is split out first, so page-level fields are read per entry. Every
  // entry lists h1/title/description before `features:`, and feature objects
  // also have a `title:` field, so a file-wide match would pick the wrong one.
  try {
    const lpSrc = await readFile(
      join(ROOT, "src/lib/seo/landingPages.ts"),
      "utf8"
    );
    const STR = /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/.source;
    const field = (chunk, re) => {
      const m = chunk.match(new RegExp(re.source.replace("__STR__", STR)));
      return m ? m[1].slice(1, -1).replace(/\\(.)/g, "$1") : null;
    };
    const chunks = lpSrc.split(/(?=\bslug:\s*["'])/).slice(1);

    for (const chunk of chunks) {
      const slugMatch = chunk.match(/^slug:\s*["']([a-z0-9-]+)["']/);
      if (!slugMatch) continue;
      const slug = slugMatch[1];
      const title = field(chunk, /\btitle:\s*(__STR__)/) || `${slug} | SimpleLecture`;
      const desc = field(chunk, /\bdescription:\s*(__STR__)/) || `${slug} — online coaching on SimpleLecture.`;
      const h1 = field(chunk, /\bh1:\s*(__STR__)/) || title;
      out.push({
        path: `/learn/${slug}`,
        title,
        description: truncate(desc, 158),
        h1,
        lead: truncate(desc, 240),
      });
    }
    console.log(`[prerender] landing pages: ${out.filter((r) => r.path.startsWith("/learn/")).length}`);
  } catch (e) {
    console.warn(`[prerender] skipping landing pages:`, e.message);
  }

  return out;
}

async function main() {
  if (!existsSync(SHELL_PATH)) {
    console.error(
      `[prerender] dist/index.html not found. Run \`vite build\` first.`
    );
    process.exit(1);
  }

  const shell = await readFile(SHELL_PATH, "utf8");
  const dynamic = await buildDynamicRoutes();
  // A Supabase fetch that failed means we would ship without course/blog/etc.
  // pages. Fail the build instead of deploying that silently.
  if (fetchErrors.length) {
    throw new Error(
      `Supabase fetch failed for ${fetchErrors.length} source(s): ${fetchErrors.join("; ")}`
    );
  }
  const allRoutes = [...ROUTES, ...dynamic];
  let wrote = 0;

  for (const route of allRoutes) {
    try {
      const html = rewriteShell(shell, route);
      const outPath =
        route.path === "/"
          ? SHELL_PATH
          : join(DIST, route.path.replace(/^\//, ""), "index.html");

      await mkdir(dirname(outPath), { recursive: true });
      await writeFile(outPath, html, "utf8");
      wrote++;
    } catch (err) {
      console.warn(`[prerender] failed ${route.path}:`, err.message);
    }
  }

  // Always copy .htaccess and robots.txt from public/ into dist/, overwriting
  // any stale copy, so the deployed files match the repo. sitemap.xml is
  // intentionally not generated by this script.
  for (const name of [".htaccess", "robots.txt"]) {
    const src = join(ROOT, "public", name);
    const dst = join(DIST, name);
    if (!existsSync(src)) {
      console.warn(`[prerender] public/${name} not found, skipping copy`);
      continue;
    }
    await copyFile(src, dst);
    console.log(`[prerender] copied public/${name} → dist/${name}`);
  }

  console.log(`[prerender] done — wrote ${wrote} pages.`);
}

main().catch((err) => {
  console.error("[prerender] failed:", err);
  process.exit(1);
});
