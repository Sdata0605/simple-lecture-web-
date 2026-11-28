# UI Brief: Kannada SSLC Karnataka page

- Route: `/kn/sslc-karnataka/` (public, no login). The English course page `/course/class-10-sslc-karnataka/` is NOT changed.
- File: `src/pages/kn/SslcKarnatakaKn.tsx`, lazy-loaded in `src/App.tsx`.
- Title (SEOHead appends the suffix): `ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ ಕರ್ನಾಟಕ 10ನೇ ತರಗತಿ ಆನ್‌ಲೈನ್ ಕೋರ್ಸ್ | SimpleLecture`
- Meta description: "ಕರ್ನಾಟಕ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ 10ನೇ ತರಗತಿ ಬೋರ್ಡ್ ಪರೀಕ್ಷೆಗೆ ಸಂಪೂರ್ಣ ತಯಾರಿ: ಗಣಿತ, ವಿಜ್ಞಾನ, ಸಮಾಜ ವಿಜ್ಞಾನ ಸೇರಿದಂತೆ ಎಲ್ಲಾ ವಿಷಯಗಳು, ಕನ್ನಡ, ಹಿಂದಿ ಮತ್ತು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ 24/7 AI ಸಂದೇಹ ಪರಿಹಾರ, ಅನಿಯಮಿತ ಅಭ್ಯಾಸ ಪ್ರಶ್ನೆಗಳು ಮತ್ತು ಮಾದರಿ ಪರೀಕ್ಷೆಗಳು."
- Canonical: `https://simplelecture.com/kn/sslc-karnataka/`
- hreflang (Helmet): `en` -> `https://simplelecture.com/course/class-10-sslc-karnataka/`, `kn` -> canonical.
- `<html lang="kn">`: set `document.documentElement.lang = "kn"` in a `useEffect` on this page only; restore the previous value on unmount. The page root also carries `lang="kn"`.
- Schema: one `@graph` with `WebPage` (`inLanguage: "kn"`) and `FAQPage` built from the Kannada FAQ below. No ratings, reviews or student counts.

## Source of the English copy
- Hero: `src/components/Hero.tsx` (`heroContent`, the SSLC hero).
- What you get: `src/components/SSLCPromoDialog.tsx` feature list + the AI personalisation list in `src/components/course/CourseAIContentSection.tsx`.
- Who it is for: `categoryAudienceMap.SSLC` in `CourseAIContentSection.tsx`.
- Subjects: SSLC subject list in `src/components/HomepageFAQSection.tsx` (Maths, Science, Social Studies, English, Kannada, Hindi).
- FAQ: SSLC-relevant entries of `HomepageFAQSection.tsx`.
- `src/lib/seo/landingPages.ts` has no SSLC entry, so nothing is taken from it.
- Course FAQs, subjects and price on the English course page come from the database (`get_course_detail`), not from source code.

## Price (no invented numbers)
The price is NOT hard-coded. The page reads it at runtime with the same read-only RPC the English page uses (`supabase.rpc("get_course_detail", { p_slug: "class-10-sslc-karnataka" })`, same React Query key `["program-detail", slug]`, so the cache is shared). It shows `price_inr` (GST-inclusive, as on the English page) and strikes through `original_price_inr` only when it is higher.
- Loading: "ಬೆಲೆ ಲೋಡ್ ಆಗುತ್ತಿದೆ…"
- Error / no price: "ಇತ್ತೀಚಿನ ಬೆಲೆಯನ್ನು ಕೋರ್ಸ್ ಪುಟದಲ್ಲಿ ನೋಡಿ."
- GST line: "18% ಜಿಎಸ್‌ಟಿ (GST) ಸೇರಿದೆ"

## Font
No Kannada web font is loaded by the app (nothing in `src/index.css`, `tailwind.config.ts` or `index.html`). Use the system fallback: page root has `lang="kn"` and an inline font stack `"Noto Sans Kannada", "Nirmala UI", "Tunga", "Kedage", system-ui, sans-serif`. No new font download. Slightly larger line-height (`leading-relaxed`) because Kannada glyphs are tall.

## Layout (mobile-first)
Shell like `SeoLanding`: `min-h-screen flex flex-col bg-background`, `SmartHeader`, `main`, `Footer`, `BottomNav` (mobile only, it hides itself on desktop).

0. Language bar (top of main, right-aligned, `text-sm`): link "English version" -> `/course/class-10-sslc-karnataka/` (`hreflang="en"`, `lang="en"`).
1. Hero (centered, `bg-gradient-to-b from-primary/5`)
   - Badge: "ಕರ್ನಾಟಕ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ · 10ನೇ ತರಗತಿ"
   - h1: "ನಿಮ್ಮ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ ಬೋರ್ಡ್ ಪರೀಕ್ಷೆಯಲ್ಲಿ 90+ ಅಂಕ ಗಳಿಸಿ"
   - Subtitle: "AI ಬೋಧನೆಯೊಂದಿಗೆ (AI Tutoring) 10ನೇ ತರಗತಿ ಬೋರ್ಡ್ ಪರೀಕ್ಷೆಗೆ ಸಂಪೂರ್ಣ ತಯಾರಿ"
   - Points (check icons):
     - "ಎಲ್ಲಾ ವಿಷಯಗಳು ಒಳಗೊಂಡಿವೆ – ಗಣಿತ, ವಿಜ್ಞಾನ, ಸಮಾಜ ವಿಜ್ಞಾನ ಮತ್ತು ಇನ್ನಷ್ಟು"
     - "ಕನ್ನಡ, ಹಿಂದಿ ಮತ್ತು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ 24/7 AI ಸಂದೇಹ ಪರಿಹಾರ"
     - "ಅನಿಯಮಿತ ಅಭ್ಯಾಸ ಪ್ರಶ್ನೆಗಳು ಮತ್ತು ಮಾದರಿ ಪರೀಕ್ಷೆಗಳು (mock tests)"
   - Primary CTA: "ಇಂದೇ ಕಲಿಯಲು ಪ್ರಾರಂಭಿಸಿ" -> `/course/class-10-sslc-karnataka/`
   - Secondary (outline): "ಬೆಲೆ ನೋಡಿ" -> `#price`
2. What you get — h2 "ನಿಮಗೆ ಏನು ಸಿಗುತ್ತದೆ" (cards, 1 col mobile / 2 col md / 3 col lg)
   - "24/7 AI ಬೋಧನೆ (AI Tutoring)"
   - "ವೀಡಿಯೊ ಪಾಠಗಳೊಂದಿಗೆ ಎಲ್ಲಾ ವಿಷಯಗಳು"
   - "ಅಭ್ಯಾಸ ಪರೀಕ್ಷೆಗಳು ಮತ್ತು ಹಿಂದಿನ ವರ್ಷಗಳ ಪ್ರಶ್ನೆಪತ್ರಿಕೆಗಳು"
   - "ನಿಮ್ಮ ಸಾಮರ್ಥ್ಯ ಮತ್ತು ದೌರ್ಬಲ್ಯಗಳಿಗೆ ತಕ್ಕಂತೆ ಬದಲಾಗುವ ಕಲಿಕೆಯ ಮಾರ್ಗಗಳು (adaptive learning paths)"
   - "ತಕ್ಷಣದ AI ಸಂದೇಹ ಪರಿಹಾರ — ಯಾವಾಗ ಬೇಕಾದರೂ ಪ್ರಶ್ನೆ ಕೇಳಿ, ಕೆಲವೇ ಸೆಕೆಂಡುಗಳಲ್ಲಿ ಉತ್ತರ ಪಡೆಯಿರಿ"
   - "ನೀವು ಇನ್ನೂ ಕರಗತ ಮಾಡಿಕೊಳ್ಳದ ವಿಷಯಗಳ ಮೇಲೆ ಗಮನ ಹರಿಸುವ ಸ್ಮಾರ್ಟ್ ಅಭ್ಯಾಸ ಪರೀಕ್ಷೆಗಳು"
   - "ಪೋಷಕರು ಮತ್ತು ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಉಪಯುಕ್ತ ಒಳನೋಟಗಳೊಂದಿಗೆ ಪ್ರಗತಿ ಟ್ರ್ಯಾಕಿಂಗ್ (progress tracking)"
3. Who it is for — h2 "ಈ ಕೋರ್ಸ್ ಯಾರಿಗಾಗಿ?" (check list, `bg-muted/40`)
   - "ಕರ್ನಾಟಕ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ ಬೋರ್ಡ್ ಪರೀಕ್ಷೆಗೆ ತಯಾರಾಗುತ್ತಿರುವ 10ನೇ ತರಗತಿ ವಿದ್ಯಾರ್ಥಿಗಳು"
   - "ಗಣಿತ, ವಿಜ್ಞಾನ ಮತ್ತು ಸಮಾಜ ವಿಜ್ಞಾನದಲ್ಲಿ 90+ ಅಂಕ ಗಳಿಸಲು ಬಯಸುವ ವಿದ್ಯಾರ್ಥಿಗಳು"
   - "ಕೈಗೆಟುಕುವ, ಉತ್ತಮ ಗುಣಮಟ್ಟದ ಕೋಚಿಂಗ್ ಪರ್ಯಾಯವನ್ನು ಹುಡುಕುತ್ತಿರುವ ಪೋಷಕರು"
   - "ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ 24/7 ಸಂದೇಹ ಪರಿಹಾರ ಬೇಕಾದ ವಿದ್ಯಾರ್ಥಿಗಳು"
4. Subjects — h2 "ವಿಷಯಗಳು"; intro "ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ 10ನೇ ತರಗತಿ ಬೋರ್ಡ್ ಪರೀಕ್ಷೆಯ ಪ್ರಮುಖ ವಿಷಯಗಳು:"; chips (2 col mobile, 3 col md): ಗಣಿತ (Maths), ವಿಜ್ಞಾನ (Science), ಸಮಾಜ ವಿಜ್ಞಾನ (Social Studies), ಇಂಗ್ಲಿಷ್ (English), ಕನ್ನಡ (Kannada), ಹಿಂದಿ (Hindi). Note under chips (`text-xs`): "ಕೋರ್ಸ್‌ನ ಸಂಪೂರ್ಣ ಅಧ್ಯಾಯಗಳ ಪಟ್ಟಿಯನ್ನು ಕೋರ್ಸ್ ಪುಟದಲ್ಲಿ ನೋಡಿ."
5. Price — `id="price"`, centered `Card` `max-w-md`, `border-primary/30`
   - h2 "ಬೆಲೆ"
   - Price `text-4xl font-bold text-primary` "₹{price_inr, en-IN}", struck original if higher
   - "18% ಜಿಎಸ್‌ಟಿ (GST) ಸೇರಿದೆ"
   - Buy button (full width): "ಕೋರ್ಸ್ ಖರೀದಿಸಿ" -> `/course/class-10-sslc-karnataka/`
   - Helper `text-xs`: "ನೋಂದಣಿ ಮತ್ತು ಪಾವತಿ ಇಂಗ್ಲಿಷ್ ಕೋರ್ಸ್ ಪುಟದಲ್ಲಿ ನಡೆಯುತ್ತದೆ."
6. FAQ — h2 "ಪದೇ ಪದೇ ಕೇಳಲಾಗುವ ಪ್ರಶ್ನೆಗಳು", `Accordion` single collapsible. Q/A exactly as in the `FAQS` array of the page file (7 items: subjects, cost, Kannada/Hindi availability, how the AI tutor works, 90+ help, free trial, difference from YouTube).

## Left out on purpose
- "Expect 70–80% questions from our Model Papers" (promo dialog) and the "₹30,000–₹1,00,000/year" coaching cost comparison: strong claims, not repeated here.
- Certificate FAQ and non-SSLC FAQs (Pharmacy/Nursing).
- Ratings, student counts, testimonials.

## Mobile
Single column, `px-4`, h1 `text-3xl` (md `text-5xl`), CTAs stack full width (`w-full sm:w-auto`), price card full width, `pb-24` on main so `BottomNav` does not cover the buy button.
