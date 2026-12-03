import { createClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";

// The sitemap is public, read-only GET content, so the wildcard origin is kept as-is.
// Do not add more permissive headers here.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const BASE_URL = "https://simplelecture.com";

// Public URL that serves this function through the Apache proxy (public/.htaccess).
// Sitemap index entries point here so Google reads every part from our own domain.
const SITEMAP_URL = `${BASE_URL}/sitemap.xml`;

// GET without ?part= returns a <sitemapindex>. GET with ?part=<name> returns that <urlset>.
// /forum and /explore are noindex (src/components/SEO/RouteNoIndex.tsx), so they are not listed.
const PARTS = ["pages", "courses", "subjects", "blog"] as const;
type Part = (typeof PARTS)[number];

// Public, non-auth-gated routes from src/App.tsx.
// Auth-gated paths must not be added here (/reels is gated inside MobileReels, so it is excluded).
// /forum is excluded because it is noindex.
// lastmod for static pages = last git change of each page source file (snapshot; update when the page changes).
// Paths blocked in public/robots.txt (/aiteacher, /invention-disclosure, /v3-trial, /reels, ...) are also excluded.
// Every path uses the trailing-slash form served by Apache.
const STATIC_PAGES: { path: string; lastmod: string }[] = [
  { path: "/", lastmod: "2026-11-29" },
  { path: "/programs/", lastmod: "2026-11-29" },
  { path: "/about/", lastmod: "2026-11-29" },
  { path: "/contact/", lastmod: "2026-11-29" },
  { path: "/support/", lastmod: "2026-11-11" },
  { path: "/privacy/", lastmod: "2026-11-29" },
  { path: "/terms/", lastmod: "2026-11-29" },
  { path: "/blog/", lastmod: "2026-11-29" },
  { path: "/how-it-works/", lastmod: "2026-11-28" },
  { path: "/pricing/", lastmod: "2026-12-03" },
  { path: "/ask-ai/", lastmod: "2026-11-28" },
  { path: "/educators/", lastmod: "2026-11-28" },
  { path: "/tools/percentage-calculator/", lastmod: "2026-11-29" },
  { path: "/kn/sslc-karnataka/", lastmod: "2026-11-28" },
];

// Programmatic SEO landing pages (/learn/:slug).
// Source of truth: src/lib/seo/landingPages.ts (LANDING_PAGES[].slug).
// The edge function cannot import from the frontend, so keep this list in sync by hand.
const LANDING_SLUGS = [
  "jee-main-online-coaching",
  "neet-2026-online-coaching",
  "class-12-physics-online-classes",
  "class-11-physics-online-classes",
  "physics-online-classes",
  "online-coaching-india",
];

// PostgREST caps a single response at 1000 rows.
const PAGE_SIZE = 1000;

// Reads every row of a query by paging with .range().
// build() must return a fresh query with a deterministic .order() so pages do not overlap.
// Any query error is thrown so the caller can return 503 instead of a partial sitemap.
async function fetchAll(
  build: (from: number, to: number) => PromiseLike<{ data: any[] | null; error: unknown }>
): Promise<any[]> {
  const rows: any[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await build(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    const page = data ?? [];
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  return rows;
}

// Escapes the five XML special characters so slugs cannot break the document.
function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// Converts a timestamp to a YYYY-MM-DD date. Returns null when missing so lastmod is omitted.
function dateOnly(value: string | null | undefined): string | null {
  return value ? String(value).split("T")[0] : null;
}

// One <url> entry. changefreq and priority are intentionally not emitted (Google ignores them).
function url(loc: string, lastmod: string | null): string {
  // Apache redirects folder URLs without the slash, so every page location must end with "/"
  // (the homepage already does). Keep in sync with src/lib/seo/canonical.ts.
  const pageLoc = loc.endsWith("/") || /\.(png|jpe?g|gif|webp|avif|svg|ico|xml|txt|json|js|css|pdf|webmanifest)$/i.test(loc) ? loc : loc + "/";
  const lastmodTag = lastmod ? `\n    <lastmod>${escapeXml(lastmod)}</lastmod>` : "";
  return `  <url>\n    <loc>${escapeXml(pageLoc)}</loc>${lastmodTag}\n  </url>`;
}

function xmlResponse(body: string): Response {
  return new Response(body, {
    headers: {
      ...corsHeaders,
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}

function unavailable(): Response {
  return new Response("Sitemap temporarily unavailable. Please retry later.", {
    status: 503,
    headers: {
      ...corsHeaders,
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "Retry-After": "300",
    },
  });
}

function notFound(): Response {
  return new Response("Unknown sitemap part.", {
    status: 404,
    headers: {
      ...corsHeaders,
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

// The index needs no database access; it only lists the parts.
function sitemapIndex(): string {
  const entries = PARTS.map(
    (part) => `  <sitemap>\n    <loc>${escapeXml(`${SITEMAP_URL}?part=${part}`)}</loc>\n  </sitemap>`
  ).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</sitemapindex>`;
}

// Builds one <urlset>. Only the requested part's query runs.
async function buildUrlset(supabase: ReturnType<typeof createClient>, part: Part): Promise<string> {
  let urls: string[];

  switch (part) {
    case "pages": {
      urls = [
        ...STATIC_PAGES.map((page) => url(`${BASE_URL}${page.path}`, page.lastmod)),
        ...LANDING_SLUGS.map((slug) => url(`${BASE_URL}/learn/${slug}`, "2026-11-28")),
      ];
      break;
    }
    case "courses": {
      const courses = await fetchAll((from, to) =>
        supabase
          .from("courses")
          .select("slug, is_coming_soon, restricted_to_user_id, updated_at")
          .eq("is_active", true)
          .order("sequence_order", { ascending: true })
          .order("id", { ascending: true })
          .range(from, to)
      );
      // lastmod uses courses.updated_at (kept current by a trigger; see migration 20261203120000).
      // Coming Soon courses (is_coming_soon = true) have no public course page to index.
      urls = courses
        .filter((c) => c.slug && !c.is_coming_soon && !c.restricted_to_user_id) // restricted courses are private
        .map((c) => url(`${BASE_URL}/course/${c.slug}`, dateOnly(c.updated_at)));
      break;
    }
    case "subjects": {
      const subjects = await fetchAll((from, to) =>
        supabase
          .from("popular_subjects")
          .select("slug, updated_at")
          .eq("is_active", true)
          .order("slug", { ascending: true })
          .range(from, to)
      );
      urls = subjects
        .filter((s) => s.slug)
        .map((s) => url(`${BASE_URL}/subject/${s.slug}`, dateOnly(s.updated_at)));
      break;
    }
    case "blog": {
      // blog_posts has no updated_at column, so lastmod uses published_at (the post's publish date).
      const posts = await fetchAll((from, to) =>
        supabase
          .from("blog_posts")
          .select("slug, published_at")
          .eq("status", "published")
          .order("slug", { ascending: true })
          .range(from, to)
      );
      urls = posts
        .filter((p) => p.slug)
        .map((p) => url(`${BASE_URL}/blog/${p.slug}`, dateOnly(p.published_at)));
      break;
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const part = new URL(req.url).searchParams.get("part");

  if (part === null) {
    return xmlResponse(sitemapIndex());
  }

  if (!(PARTS as readonly string[]).includes(part)) {
    return notFound();
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!
    );

    return xmlResponse(await buildUrlset(supabase, part as Part));
  } catch (err) {
    console.error("Sitemap generation error:", err);
    return unavailable();
  }
});
