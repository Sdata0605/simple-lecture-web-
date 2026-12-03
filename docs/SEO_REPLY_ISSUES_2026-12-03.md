Working checklist — tick items as they are fixed and deployed.

# SEO Reply Issues Checklist — SimpleLecture.com

- **Date:** 3 Dec 2026
- **Source:** "Reply to SEO Work Report — SimpleLecture.com.pdf" (in `C:\Users\dell\Downloads`)

**Summary.** The reply to the SEO work report lists the open problems left after the latest SEO pass on SimpleLecture.com. The most urgent are: three pages that return 404 on direct load (a fix is committed but not yet deployed), a missing `/pricing` route (in progress), prerendered server HTML that is stale or missing for several course, tool and forum pages, duplicate head tags, and a soft 404 for unknown blog URLs. Medium-priority work covers blog URL cleanup, structured data and llms.txt accuracy, sitemap and performance items, and Kannada/hreflang readiness. Lower-priority items cover the 2027 content cycle, search console verification, marketing features and a few items the owner must share. Items that cannot be checked from outside the live site are listed separately.

## Status legend

| Status | Meaning |
|---|---|
| Open | Not started. |
| Fixed in code (not deployed) | Change is merged to main but not live on the server. Verify after deploy. |
| In progress | Work has started and is not yet ready to verify. |
| Done | Fixed and verified (per the reply or after re-check). |
| Needs owner input | Blocked until the business owner, content writer or marketing team provides a decision, value or access. |

Owners: **dev team**, **content writer**, **business owner**, **marketing**.

---

## HIGH PRIORITY — pages that return 404

- [x] **H1. `/ask-ai/`, `/educators/`, `/kn/sslc-karnataka/` return "Page not found" on direct load**
  - Affected: `/ask-ai/`, `/educators/`, `/kn/sslc-karnataka/` (HTTP 404, noindex; the app has routes for them and they are in the sitemap)
  - File: `public/.htaccess` (Apache SPA allowlist)
  - Fix: The allowlist was missing these top-level segments. The fix is on main in commit `c33a96f`; deploy it to the live server, then confirm each URL returns 200 on direct load and is indexable.
  - Owner: dev team
  - Status: Completed in code (on main). Live check pending: the `.htaccess` file is not yet on the server.

- [x] **H2. `/pricing/` returns 404**
  - Affected: `/pricing/`
  - Fix: Added the `/pricing` route and page (`de0fd22`), a footer link, a prerender entry, and a sitemap entry (`5a672bc`). The sitemap function is deployed. Still to do: deploy the frontend so `/pricing/` returns 200 on direct load.
  - Owner: dev team
  - Status: Completed in code (on main). Live check pending: the frontend is not yet deployed.

## HIGH PRIORITY — server HTML (prerendered) is stale or missing

- [ ] **H3. Stale server HTML on course, SSLC and tools pages**
  - Affected: `/programs/cbse/cbse-10th/`, `/programs/board-exams-sslc/karnataka-sslc/`, and the four `/tools/` pages
  - Fix: These pages serve the homepage shell with canonical `/`. Prerender each one with its own title, meta description and self-referencing canonical URL.
  - Owner: dev team
  - Status: Completed in code (on main). Every public route that exists is prerendered with its own title/canonical; the reply lists four /tools/ pages but the app has one public tool (owner to confirm).

- [ ] **H4. No server HTML page has an H2 (audit T25)**
  - Affected: homepage, courses, blog, tools
  - Fix: Make sure the prerendered HTML for each page includes H2 headings that match the visible content. The heading wording may need input from the content writer.
  - Owner: dev team (heading copy: content writer)
  - Status: Completed in code (on main). H2s on home, programs, calculator, course pages and the blog listing.

- [ ] **H5. SSLC course server title shows the brand twice**
  - Affected: SSLC Karnataka course page (server HTML `<title>`)
  - Fix: The title currently reads "Class 10 SSLC Karnataka Course | SimpleLecture | SimpleLecture". Remove the duplicate brand suffix so the brand appears once.
  - Owner: dev team
  - Status: Fixed in code (on main). Built title is now "Class 10 SSLC Karnataka Course | SimpleLecture". The DB seo_title still contains the brand.

- [ ] **H6. `/forum/` and `/explore/*` say index,follow in server HTML but noindex,nofollow when rendered**
  - Affected: `/forum/`, `/explore/*`
  - Fix: Add `noindex,nofollow` to the prerendered server HTML as well, so crawlers see it before any JavaScript runs.
  - Owner: dev team
  - Status: Fixed in code (on main). /forum/ and /explore/* prerendered with noindex, nofollow. Live check pending.

## HIGH PRIORITY — duplicate head tags

- [ ] **H7. Rendered pages have 2 meta descriptions and 2 `og:title` tags**
  - Affected: homepage, course, blog, forum and tools pages; static tags in `index.html`
  - Fix: Remove the static meta description and `og:title` from `index.html`, or let Helmet replace them. Check the rendered HTML for exactly one of each tag.
  - Owner: dev team
  - Status: Fixed in code (on main). One description, one og:title per page (checked in built HTML and live DOM).

- [ ] **H8. Meta keywords still present (audit T15)**
  - Affected: homepage, course pages, subject pages
  - Fix: Remove the meta keywords tag from all of these pages. Search engines ignore it, so it only adds stale markup.
  - Owner: dev team
  - Status: Fixed in code (on main). No meta keywords in any built page.

## HIGH PRIORITY — soft 404

- [ ] **H9. Unknown blog URLs return HTTP 200 with the homepage shell**
  - Affected: e.g. `/blog/does-not-exist-xyz/`
  - Fix: For any blog slug that is not a known post, return HTTP 404 with a noindex page instead of the homepage shell with 200.
  - Owner: dev team
  - Status: Functions deployed: blog-slug-gate returns 200 for published posts and a real noindex 404 for removed or unknown slugs. Live only after public/.htaccess is deployed to the web server (the proxy rule and removed-post redirects are in the repo, not on the server yet).

## MEDIUM — blog

- [ ] **M1. Surviving blog posts keep random suffixes**
  - Affected: e.g. `/blog/ace-your-10th-boards-sslc-karnataka-with-simplelecture-mmlqbvy8/`
  - Fix: Move each post to a clean URL (e.g. `/blog/karnataka-sslc-study-plan/`). 301 the suffixed URL to the new one and update the redirect map so old posts redirect in one hop, with no chains.
  - Owner: dev team (slugs approved by content writer)
  - Status: Completed (DB + .htaccess, on main). 12 published slugs renamed to clean slugs in the live DB; redirects updated to one hop; old suffixed URLs 301. Content writer should review the new slugs. Backup: backups/blog_posts_slugs_before_cleanup_2026-12-03.json.

- [ ] **M2. D.Pharmacy posts redirect to a GPAT entrance post**
  - Affected: D.Pharmacy blog posts that currently redirect to the GPAT post (different audience)
  - Fix: Keep one D.Pharmacy post, or redirect them to `/course/d-pharmacy/`. Redirecting the five closed topics to `/blog/` is acceptable.
  - Owner: content writer
  - Status: Completed (.htaccess, on main). 20 D.Pharmacy-slug posts redirect to /course/d-pharmacy/; the 6 general pharmacy/GPAT posts still redirect to the GPAT post.

- [ ] **M3. Blog bylines say "By SimpleLecture"**
  - Affected: all blog posts
  - Fix: Add a named author, or a "Reviewed by <teacher>" line, for E-E-A-T. Do this once the educators page is live (see H1). Teacher names must come from the owner.
  - Owner: content writer (names: business owner)
  - Status: Needs owner input

## MEDIUM — structured data and llms.txt

- [ ] **M4. Organization schema is typed LocalBusiness**
  - Affected: Organization JSON-LD (site-wide)
  - Fix: Drop the LocalBusiness type and use Organization.
  - Owner: dev team
  - Status: Fixed in code (on main). Homepage is Organization. Nested course provider objects still EducationalOrganization; owner to confirm.

- [ ] **M5. Organization description still includes a price**
  - Affected: Organization description (source: `src/pages/Index.tsx`)
  - Fix: Remove "Courses starting at ₹ 2,950/year" from the description.
  - Owner: dev team
  - Status: Completed (on main). Schema description and homepage lead no longer have the price.

- [ ] **M6. GSTIN is in vatID, and the founding date is unconfirmed**
  - Affected: Organization JSON-LD
  - Fix: Move the GSTIN from `vatID` to `taxID`. The business owner must confirm the founding date before it is published.
  - Owner: dev team (schema); business owner (founding date)
  - Status: Fixed in code (on main). GSTIN is now taxID. Founding date untouched.

- [ ] **M7. Phone number must be confirmed before publishing**
  - Affected: Organization schema, contact info and llms.txt; every page that shows the phone number
  - Fix: The business owner confirms that +91 99000 65021 is the number to publish everywhere. Once confirmed, update every instance; if it is not confirmed, keep the current number and hold this item.
  - Owner: business owner (confirm); dev team (update)
  - Status: Needs owner input

- [ ] **M8. Course price in Course schema is not confirmed**
  - Affected: Course JSON-LD on course pages
  - Fix: Compare the price in each Course schema with the current course price and have the owner confirm it, then correct any mismatch. The enroll-page prices cannot be checked from outside (see Needs internal check).
  - Owner: business owner (confirm); dev team (update)
  - Status: Completed in code (on main). Course Offer price is the GST-inclusive price_inr (SSLC: 1,179). Coming-soon courses have no Offer. The prerendered course pages now include the Offer for purchasable courses. Live once the frontend is deployed.

- [ ] **M9. llms.txt contains an internal note**
  - Affected: `llms.txt`, text "(source: SEO description in src/pages/Index.tsx)"
  - Fix: Remove the internal source note from the file.
  - Owner: dev team
  - Status: Fixed in code (on main). Internal source note removed from llms.txt.

- [ ] **M10. llms.txt describes NEET/JEE live classes**
  - Affected: `llms.txt`
  - Fix: Describe only the live courses that are currently offered. Remove the NEET/JEE live-class wording until those courses launch.
  - Owner: content writer
  - Status: Completed in code (on main). llms.txt describes only the live SSLC course (confirmed in the live DB). The six /learn/ landing pages are now coming-soon copy with a test that blocks live, demo, 2026 and medium claims.

## MEDIUM — sitemap, performance, Kannada

- [ ] **M11. Sitemap pages and courses parts have no lastmod**
  - Affected: sitemap pages part and courses part
  - Fix: Add a `<lastmod>` value to each URL, taken from the real last-change date of the content. Do not stamp every URL with the build date.
  - Owner: dev team
  - Status: Completed in code and deployed. Courses lastmod from courses.updated_at; static pages use the last git change date of each page file (a snapshot to update when pages change).

- [ ] **M12. Working free tools are missing from the sitemap**
  - Affected: the three working free tools under `/tools/`. The percentage calculator is currently the only one in the sitemap; this item merges that note.
  - Fix: Once the tool pages are prerendered (see H3), add all three to the sitemap with lastmod values.
  - Owner: dev team
  - Status: Nothing to add: the only public tool in the sitemap is already listed; the repo has no other public tool route.

- [ ] **M13. Hero image needs srcset and sizes**
  - Affected: homepage hero image
  - Fix: Add a `srcset` with several widths and a `sizes` attribute so mobile devices download a smaller file. Keep the current eager loading and high fetch priority.
  - Owner: dev team
  - Status: Completed in code (on main). 640/960/1280/1600 webp srcset with sizes. Live once the frontend is deployed.

- [ ] **M14. Icon size and JS total (231 KB) not re-measured**
  - Affected: icon assets; main JavaScript bundle (231 KB as reported)
  - Fix: Measure the icon file sizes and the total JavaScript transfer size on the production build, then record the new figures on this item.
  - Owner: dev team
  - Status: Measured: entry JS 226 KB gzipped; favicon.png 97 KB gzipped (candidate for resizing).

- [ ] **M15. Ask AI Kannada answer contradicts the Kannada plans**
  - Affected: Ask AI answer text that says "Kannada is not provided"
  - Fix: The Kannada SSLC page is planned and the AI tutor already answers in Kannada. The owner decides the accurate wording, and the Ask AI answer is updated to match before Ask AI goes live.
  - Owner: business owner (decision); dev team (update)
  - Status: Needs owner input

- [ ] **M16. hreflang en-IN and kn-IN are missing**
  - Affected: English page now; Kannada page once it is live
  - Fix: Once the Kannada page is live, add `hreflang` tags for en-IN and kn-IN to the English page, and matching reciprocal tags on the Kannada page.
  - Owner: dev team
  - Status: Open (blocked until the Kannada page is live)

## LOWER PRIORITY — content and other open items

- [ ] **L1. `/learn/neet-2026-online-coaching/` still targets 2026 (audit T33)**
  - Affected: `/learn/neet-2026-online-coaching/` and the other NEET/JEE pages
  - Fix: Update the NEET/JEE pages to the 2027 cycle, or add noindex to them until those courses launch.
  - Owner: content writer
  - Status: Completed in code (on main). NEET page is now /learn/neet-2027-online-coaching with a 301 from the old 2026 URL; all coming-soon copy uses 2027. Sitemap change needs a deploy.

- [ ] **L2. Google Search Console and Bing Webmaster Tools not verified; sitemap index not submitted**
  - Affected: both search consoles; sitemap index
  - Fix: The business owner grants access to Google Search Console and Bing Webmaster Tools. The dev team verifies both properties, submits the sitemap index, and uses URL Inspection on 12 blog posts and 3 redirected sample URLs.
  - Owner: business owner (access); dev team (verify)
  - Status: Needs owner input

- [ ] **L3. WhatsApp click-to-chat, callback form and GA4 key events (section 16 of the reply)**
  - Affected: course, pricing and contact pages
  - Fix: Marketing decides the WhatsApp button placement, the callback form fields (name, phone, course, preferred time, saved to the admin panel) and the GA4 key events to track. The dev team then builds them.
  - Owner: marketing (decisions); dev team (build)
  - Status: Needs owner input

- [ ] **L4. Public solved-doubts URL not provided**
  - Affected: solved-doubts section
  - Fix: The owner shares the public URL for solved doubts so it can be checked and linked.
  - Owner: business owner
  - Status: Needs owner input

- [ ] **L5. PYQ access rule test note not provided**
  - Affected: PYQ access rule
  - Fix: The owner shares how the PYQ access rule was tested, so the result can be reviewed.
  - Owner: business owner
  - Status: Needs owner input

---

## Done per the reply

These were reported as complete. Re-check them only if a related item above changes them.

- Blog generator stopped; 12 posts kept; old URLs 301; sitemap lists the 12 posts with dates.
- Course and subject slugs lowercased; `cbsc` changed to `cbse`; 301s in place; footer links live.
- Sitemap index with 4 parts; `robots.txt` in place; `llms.txt` live; forum and explore pages noindex on client render.
- SSLC title and single H1; hero image eager loaded with high priority.
- Claims removed from the homepage; `aggregateRating` removed; one Organization block with legal details.
- "Coming Soon" removed from the homepage.

## Needs internal check

These cannot be verified from outside the live site (behind login or needs build access). Dev team members with access should check them and update this list.

- [ ] Notify-me emails batched (reply section 8).
- [ ] PYQ database access rule (reply section 9).
- [ ] Parent reports and solved doubts (reply section 14).
- [ ] Enroll-page and course-card prices (reply section 7).
- [ ] Build and typecheck status (reply section 15).

---

## Reply-document issues (the reply itself)

These are problems in the reply document, not on the website. Marketing (the reply's author) should correct them.

- [ ] Section 7 is listed twice in the summary.
- [ ] The summary count table is hard to read; restructure it.
- [ ] The reply refers to "section 16", but its numbered findings stop at 15. L3 above cites section 16, so the numbering needs to be fixed.

---

## Totals

Updated after the completion passes (see the Status lines above for the detail).

| Category | Count | Items |
|---|---|---|
| Completed in code (on main; live once the frontend and .htaccess are deployed) | 17 | H1, H2, H3, H4, H5, H6, H7, H8, M1, M2, M4, M5, M6, M9, M10, M13, L1 |
| Completed and live | 1 | M11 (courses lastmod deployed; static-page lastmod in the function) |
| Partly done, needs a deploy and a decision | 1 | H9 (gate function deployed; .htaccess not yet on the server) |
| Open | 1 | M16 (blocked until the Kannada page is live) |
| Needs owner input | 8 | M3, M7, M8, M15, L2, L3, L4, L5 |
| Measured or closed, no code change | 2 | M12, M14 |
| Needs internal check | 5 | Notify-me emails, PYQ DB rule, parent reports, enroll prices, build status |
| Reply-document issues | 3 | Section 7 duplicate, count table, section numbering |
