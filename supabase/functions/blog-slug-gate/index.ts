import { createClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";

// Gate for /blog/<slug> URLs that have no prerendered file on the Apache host.
// Apache (public/.htaccess) proxies such requests here, so the HTTP status reflects the database:
//   - published post  -> 200 with the SPA shell (the client renders the post)
//   - unknown, removed or unpublished slug -> 404 with noindex
//   - database error -> 503 (never 404 a real post because of an outage)
// Public read-only GET; the wildcard origin matches the other public functions.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SITE_ORIGIN = "https://simplelecture.com";
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function notFoundPage(): Response {
  const body = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="robots" content="noindex, nofollow" />
<title>Post not found | SimpleLecture</title>
<meta name="description" content="This blog post does not exist or has been removed." />
</head>
<body>
<main style="max-width:680px;margin:4rem auto;padding:0 1rem;font-family:system-ui,sans-serif;">
<h1>Post not found</h1>
<p>This blog post does not exist or has been removed.</p>
<p><a href="${SITE_ORIGIN}/blog/">Browse all SimpleLecture blog posts</a></p>
</main>
</body>
</html>`;
  return new Response(body, {
    status: 404,
    headers: {
      ...corsHeaders,
      "Content-Type": "text/html; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "public, max-age=300",
    },
  });
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET" && req.method !== "HEAD") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  // The proxy appends the slug as the last path segment.
  const segments = new URL(req.url).pathname.split("/").filter(Boolean);
  const slug = decodeURIComponent(segments[segments.length - 1] ?? "").toLowerCase();
  if (!slug || !SLUG_RE.test(slug)) return notFoundPage();

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!
  );

  const { data, error } = await supabase
    .from("blog_posts")
    .select("slug")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    return new Response("Temporarily unavailable", {
      status: 503,
      headers: { ...corsHeaders, "Retry-After": "60", "Cache-Control": "no-store" },
    });
  }
  if (!data) return notFoundPage();

  // Published post that has no prerendered file yet: serve the SPA shell, which renders the post.
  const shell = await fetch(`${SITE_ORIGIN}/index.html`, { headers: { Accept: "text/html" } });
  if (!shell.ok) {
    return new Response("Temporarily unavailable", {
      status: 503,
      headers: { ...corsHeaders, "Retry-After": "60", "Cache-Control": "no-store" },
    });
  }
  const html = await shell.text();
  return new Response(req.method === "HEAD" ? null : html, {
    status: 200,
    headers: {
      ...corsHeaders,
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
});
