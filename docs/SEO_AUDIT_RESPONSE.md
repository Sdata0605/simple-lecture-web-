# SimpleLecture.com: Response to the SEO Audit

**Audit:** "SimpleLecture.com — SEO Audit & Recommendations" (27 Nov 2026, 17 pages)
**Status check:** code review of the web app repository, 27 Nov 2026

Thank you. We have read the full audit. This document lists each finding and where it stands:

- **Done:** the fix is already in the code.
- **Ongoing:** work has started but is not finished.
- **To fix:** confirmed in the code, and the fix has not started.
- **Questions:** we need your decision or information before we can act.

Status here means what the code shows. Some fixes may not be live yet. Each item needs checking on the live site after release.

---

## 1. Summary

| Status | Count | What it covers |
|---|---|---|
| Done | 3 | Hero image loading, trailing-slash canonicals, real 404 pages |
| Ongoing | 1 | Blog consolidation plan (agreed, not yet executed) |
| To fix | 31 | Blog generator, footer links, trust claims, head tags, sitemap, schema, performance, copy |
| Questions | 12 | Facts and decisions we need from you |

**Most urgent:** the daily blog generator is still scheduled. A new near-duplicate post is created every night at 00:30 (see 3.1). We should stop it first.

---

## 2. Done

| # | Audit finding | What the code shows | Note |
|---|---|---|---|
| D1 | Hero image lazy-loaded (LCP ~6 s) | `src/components/Hero.tsx`: the first slide is `loading="eager"` with `fetchpriority="high"`. Other slides stay lazy. | Confirm the LCP score on the live site with PageSpeed Insights. The audit's test may have been on an older build. |
| D2 | Internal links and canonicals end in a slash | `src/lib/seo/canonical.ts` adds the trailing slash to canonical URLs, and `SEOHead.tsx` uses it. | Links in navigation and cards still need a full check (see T9). |
| D3 | Unknown URLs return 404 with noindex | Confirmed in the audit. No change needed. | Keep as is. |

---

## 3. Ongoing

| # | Audit finding | Current state | Next step |
|---|---|---|---|
| O1 | Blog consolidation (258 posts to about 19) | The plan is agreed. No posts have been merged or redirected yet. | Choose the survivor for each topic (see Q1), then add 301 redirects and update the sitemap. |

---

## 4. To fix

### 4.1 Urgent: stop the blog generator and clean up posts

**T1. The daily blog generator is still running.**
- The database migration `supabase/migrations/20260311060117_...sql` schedules job `generate-daily-blog-post` at 00:30 every day. It calls the `generate-blog-post` function.
- No later migration removes this job.
- The server API also has a `BLOG_DAILY_ENABLED` setting, which must be checked.
- **Action:** remove the cron job and set `BLOG_DAILY_ENABLED` to off. Then confirm that no new post is created the next night.

**T2. 258 near-duplicate blog posts, 41 repeated headlines.**
- **Action:** merge each topic into one survivor (about 19 topics, listed in the audit). Add 301 redirects for all others. Remove the redirected posts from the sitemap. Do not delete the posts, because some may be linked from outside.
- Remove the random 8-character suffix from new slugs.

**T3. Blog index and blog schema.**
- The `/blog/` index links to posts without trailing slashes, and blog posts have no `lastmod` date in the sitemap. The blog table has no `updated_at` column.
- **Action:** link to trailing-slash URLs, add pagination when posts pass about 30, add a named author and a "Reviewed by" line, and use real Person schema for authors.

### 4.2 Broken or misleading links and copy

**T4. Footer "Popular searches" links point to homepage-style pages.**
- `src/components/Footer.tsx` lines 53–68 and 139–144 link to `/programs/cbse`, `/programs/puc`, `/programs/board-exams-sslc`, `/programs/pharmacy-courses` and their sub-pages. None of these is in the sitemap.
- **Action:** build real pages with their own title, H1 and canonical, or remove the links (see Q2).

**T5. Misspelled slug "cbsc".**
- `cbsc` appears in `src/components/Footer.tsx` and in migration files. Migrations are history, so only the app links need changing.
- **Action:** change the links to `cbse-class-10`, `cbse-class-11` and `cbse-class-12`, and add 301 redirects from the old URLs.

**T6. Typos and slugs.**
- The audit found mixed-case and bracketed URLs, plus "Acccoutancy", "Puc" and "Complete Education at Affordable Per Course". "Acccoutancy" was not found in the code, so it may be stored in the database.
- **Action:** lowercase and hyphenate slugs, add 301 redirects, and correct the names in the database.

**T7. "Free with your own Gemini key" shown to students and parents.**
- `src/components/aiteacher/AITeacherSettingsPanel.tsx` line 244.
- **Action:** reword it for students and parents, and move the technical detail to an FAQ (see Q9).

**T8. Coming Soon courses shown on the site.**
- The audit found 6 of 8 featured courses and 13 of 14 program tabs marked "Coming Soon". The admin has a Coming Soon flag, but the public pages still show many of these courses.
- **Action:** show only live courses. Put upcoming courses behind a "Notify me" waitlist (see Q8).

**T9. Internal links that go through redirects.**
- Navigation and footer links such as `/programs`, `/about` and `/course/...` still need to point to their final trailing-slash URLs.
- **Action:** check every `<Link to>` and `<a href>` in nav, footer and cards, and point each to its final URL.

### 4.3 Trust claims and structured data

**T10. aggregateRating in the Organization schema.**
- `src/lib/seo/structuredData.ts` lines 20 and 61 include `aggregateRating` (4.9 from 50,000 ratings). The audit says this is self-published and must be removed.
- **Action:** remove it from the Organization schema. Add it to Course markup only when there are real, verifiable on-page reviews (see Q3).

**T11. Duplicate Organization schema.**
- The Organization is declared in the static HTML and again in an `@graph` on the homepage.
- **Action:** keep one, with `@id: https://simplelecture.com/#org`, and reference it from Course and Article.

**T12. Ratings and student counts that don't match.**
- The homepage says 4.9; the SSLC course card says 4.5 (50,000). The "95% success rate", "India's first AI-powered learning platform" and "99% lower cost" claims have no stated source.
- **Action:** make every visible number match one verified source, or remove it (see Q3 to Q5).

**T13. Schema additions for Course, VideoObject and Person.**
- Add `hasCourseInstance`, `offers` (INR, including GST), `inLanguage` and `educationalLevel` to Course. Add VideoObject for free lessons. Add Person for real teachers and reviewers.
- Drop `LocalBusiness` unless there is a walk-in address. The founding date (2024) also needs checking (see Q5).

### 4.4 Head tags, titles and sitemap

**T14. Duplicate meta tags after the page loads.**
- `index.html` lines 7–9 hold a static title, description and keywords. `react-helmet-async` (`SEOHead.tsx`) writes them again, so pages end up with two descriptions and two sets of og and twitter tags. The title also changes after load.
- **Action:** remove the SEO tags from `index.html` (keep charset and viewport only), or mark every static tag so Helmet replaces it. Target: one title and one description per page.

**T15. meta keywords.**
- `index.html` line 9 and `SEOHead.tsx` line 62. Google and Bing ignore this tag.
- **Action:** remove it everywhere.

**T16. Doubled brand in titles.**
- The SSLC course title reads "… | SimpleLecture | SimpleLecture".
- **Action:** add the brand once, in the title template.

**T17. Sitemap.**
- `supabase/functions/dynamic-sitemap/index.ts` lists `changefreq` and `priority`, which Google ignores. Only 62 of 343 URLs have `lastmod`. Blog URLs have no `lastmod`. Duplicates and "Coming Soon" courses are included.
- **Action:** split into a sitemap index (pages, courses, subjects, blog). Add real `lastmod` to every URL. Include only finished, indexable pages.

**T18. Forum and /explore pages are thin.**
- `/forum/` and `/explore/*` are indexed with about 220-word shells.
- **Action:** add `noindex` to the forum until it has real threads. Merge or expand `/explore/*`.

### 4.5 Content and conversion

**T19. Homepage title, H1 and offer do not match.**
- The title targets NEET and JEE. The H1 says "Ace Your SSLC Exams". The one course you can buy is SSLC.
- **Action:** use one title and H1 for the SSLC offer (see Q7 for the price). Give other exams their own pages later.

**T20. Hero carousel repeats the same CTAs and image.**
- Three slides repeat the same claims and the hero file is requested five times.
- **Action:** use one static hero with one H1 (see T21 for the image).

**T21. Oversized images.**
- The header icon is 111 KB for a 72×72 icon, and the hero is not sized for its display width.
- **Action:** re-export the icon at 144×144 (about 5 KB), and add `srcset` and `sizes` to the hero.

**T22. Pricing is inconsistent.**
- Cards show ₹2,950. The offer shows ₹999 + 18% GST = ₹1,179. The schema says "from ₹2,950/year". The code search did not find ₹2,950 in the components, so the values may come from the database or the schema.
- **Action:** confirm the current price (see Q7), then show one GST-inclusive "from" price everywhere.

**T23. Subject pages use one template.**
- `/subject/maths/` and `/subject/acccoutancypuc/` share the same description, which says "Aligned to NEET, JEE & board syllabi" even for Accountancy.
- **Action:** write unique copy for each subject: board, class, chapters, sample video and a free practice set.

**T24. Course page details are missing.**
- Students search for syllabus, number of videos and hours, teacher credentials, languages, a demo video, board-exam dates, refund policy and FAQs.
- **Action:** add these to each course page, starting with the SSLC course.

### 4.6 Performance and prerendering

**T25. Prerendered pages have no content.**
- The prerendered HTML has a title, one H1 and a short paragraph, with 0 H2s. The live homepage has about 40 headings, added by JavaScript. Bots such as GPTBot and PerplexityBot see only the stub.
- A prerender script exists (`scripts/prerender-static.mjs`). It must be checked to see whether it renders the full page content.
- **Action:** prerender the full content for course, program, learn and blog pages. Test with: `curl -s https://simplelecture.com/course/karnataka-sslc-class-10/ | grep -c "<h2"`. The count must be above 0.

**T26. JavaScript and third-party tags.**
- About 361 KB of JavaScript and 75 requests on the homepage. Meta Pixel and GA4 load early.
- **Action:** split the code by route, load the AI Teacher widget, promo dialog and FAQ after first paint, and load tracking through a consent manager (this also supports India's DPDP Act).

**T27. Server response time (TTFB about 0.83 s).**
- **Action:** serve prerendered HTML from a CDN edge cache with long cache headers.

### 4.7 Trust and E-E-A-T (new pages)

**T28. Educators page.** Names, qualifications, years of teaching and board specialisation, for every educator the site refers to.

**T29. Company details in the footer and contact page.** Company name, registered address, GSTIN, and a clear refund policy (see Q11).

**T30. Named testimonials.** Replace anonymous testimonials with named students (with consent), school, board, year and marks. Link the YouTube channel.

**T31. Label AI teachers as AI.** The "Expert AI Teachers" have human names and photos (see Q6).

### 4.8 New pages and features (the audit's growth plan)

These are not bugs. They are the audit's recommended roadmap. We will plan them after the clean-up.

| # | Item | Status |
|---|---|---|
| G1 | Free SSLC/PUC/CBSE question paper hub, with HTML solutions | To plan |
| G2 | Chapter-wise free notes and solutions pages | To plan |
| G3 | Public, moderated AI doubt answers with QAPage schema | To plan |
| G4 | Free tools: result calculator, exam countdown, grade converter | To plan |
| G5 | Kannada pages with hreflang (/kn/) | To plan |
| G6 | Exam news and dates page per board | To plan |
| G7 | Free trial or demo without signup (one chapter plus 5 AI questions) | To plan |
| G8 | WhatsApp chat, callback request, parent progress reports | To plan |
| G9 | Transparent pricing page with GST, validity and refund policy | To plan |
| G10 | Waitlists on every Coming Soon course | To plan |
| G11 | Search Console, Bing Webmaster Tools and GA4 key events (signup, trial, purchase, WhatsApp click) | To plan |

---

## 5. Questions for you

We cannot act on these without your answer.

| # | Question | Why we need it |
|---|---|---|
| Q1 | Can we stop the daily blog generator now, and which post should survive for each topic? | Stops new duplicates (T1) and lets us do the merge (T2). |
| Q2 | For the footer links, should we build real CBSE, PUC, SSLC and Pharmacy pages, or remove the links until the pages exist? | Decides T4. |
| Q3 | Where does the 4.9 rating and "50,000" come from? Can we link a verifiable source such as Google Business Profile or Play Store reviews? | Decides T10 and T12. If there is no source, the claim must go. |
| Q4 | How are "50,000 students" and "95% success rate" measured? | Decides T12. |
| Q5 | Is the founding date 2024 correct? | Decides T13. |
| Q6 | Should the "Expert AI Teachers" keep their names and photos, labelled as AI? | Decides T31. |
| Q7 | What is the current price for the SSLC course: ₹999 + GST, ₹2,950, or another figure? | Decides T19 and T22. |
| Q8 | Should Coming Soon courses be hidden, or shown with a "Notify me" waitlist? | Decides T8. |
| Q9 | Who pays for the AI, and what should the students and parents see instead of "your own Gemini key"? | Decides T7. |
| Q10 | Can you give us access to Google Search Console and Bing Webmaster Tools, so we can verify the domain and submit the sitemap? | Needed for indexing checks and the baseline KPIs. |
| Q11 | Please confirm the company name, registered address, GSTIN, phone number and refund policy to publish in the footer. | Decides T29. |
| Q12 | Should the homepage focus only on SSLC for now, with NEET and JEE moved to their own pages later? | Decides T19. |

---

## 6. Next steps

1. **This week:** stop the blog generator (T1), remove `aggregateRating` (T10), fix the duplicate head tags and meta keywords (T14, T15), and fix the "cbsc" links (T5).
2. **Next:** answer Q1 to Q12, then start the blog merge and redirects (T2, T3) and the footer pages or link removal (T4).
3. **Then:** the performance and prerender work (T25 to T27), and the sitemap split (T17).
4. **Later:** the growth features in section 4.8.

Please send answers to the questions in section 5. Tell us if you want us to start the "this week" items now.
