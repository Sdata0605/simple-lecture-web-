# UI Brief: Kannada SSLC page matches the English course layout

- Route: `/kn/sslc-karnataka/`. File: `src/pages/kn/SslcKarnatakaKn.tsx`.
- Reference: `src/pages/ProgramDetail.tsx` for slug `class-10-sslc-karnataka` (route `/course/class-10-sslc-karnataka/`). The English page is not changed.
- Kept from the first version (`docs/briefs/kn-sslc.md`): title, meta description, canonical `https://simplelecture.com/kn/sslc-karnataka/`, hreflang `en`/`kn`, `<html lang="kn">` (set on mount, restored on unmount), root `lang="kn"`, Kannada system font stack, Kannada FAQ + FAQPage schema. A BreadcrumbList is added to the schema.

## Data (read-only, same as English)
`supabase.rpc("get_course_detail", { p_slug: "class-10-sslc-karnataka" })` with the same React Query key `["program-detail", slug]`. From it the page uses: `price_inr`, `original_price_inr`, `offer_active` / `offer_content` (offer on/off), `duration_months`, `course_subjects` (order, slugs, thumbnails), `course_categories`, `batch_info` (enabled, validity, subjects, feature titles), `promotional_video_url`, `id`. Free-preview count: `useCourseFreeAccess(course.id)` (same hook as English). No price is hard-coded.

Database text is English, so names are mapped to Kannada with small dictionaries in the page (categories, subjects, batch features, month names in the validity). Unknown values fall back to the database text.

## Shared components reused (Kannada passed as props)
New optional props, English defaults, so the English page renders exactly as before:
- `OfferBanner`: `content` (label, title, subtitle, CTA) and `labels` (Live now, Limited time, Save, OFF).
- `OfferBadge`: `label`.
- `OfferPrice`: `labels` (Save, OFF).
- `AboutTheBatch`: `labels` (Course validity, Key feature).
- `FreePreviewCard`: `copy` (eyebrow, title, body, CTA).

Not reusable without changing them: `CourseBelowFold`, `CourseAIContentSection`, `CourseTrustSection` (English text hard-coded, and they carry claims, see below). Their markup and classes are copied into the page with Kannada text. `YouTubeFacade` is private to `ProgramDetail.tsx`, so a copy lives in the Kannada page.

## Desktop, section by section (same order and classes as English)
| # | English | Kannada |
|---|---|---|
| 1 | Breadcrumb: Home > Programs > Class 10 (SSLC - Karnataka) | ಮುಖಪುಟ > ಕೋರ್ಸ್‌ಗಳು > 10ನೇ ತರಗತಿ (ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ - ಕರ್ನಾಟಕ); right side: "English version" link (`hreflang="en"`) |
| 2 | Offer banner (only while `offer_active`) | `OfferBanner`. Ribbon: ಪರೀಕ್ಷಾ ಸೀಸನ್ ಆಫರ್ / ಸೀಮಿತ ಅವಧಿ. Pill: ಈಗ ಲೈವ್. Title: ಪರೀಕ್ಷಾ ಸೀಸನ್ ಆಫರ್ ಈಗ ಲಭ್ಯವಿದೆ. Subtitle: 10ನೇ ತರಗತಿ ಕರ್ನಾಟಕ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ ಸಂಪೂರ್ಣ ಕೋರ್ಸ್ ವಿಶೇಷ ಬೆಲೆಯಲ್ಲಿ. ಮಾನ್ಯತೆ: {validity from DB, e.g. ನವೆಂಬರ್ 2026 ರಿಂದ ಏಪ್ರಿಲ್ 2027}. Price from DB; ಉಳಿತಾಯ ₹X; N% ರಿಯಾಯಿತಿ. CTA: ಆಫರ್ ಬೆಲೆಯಲ್ಲಿ ನೋಂದಾಯಿಸಿ -> `/enroll/class-10-sslc-karnataka` |
| 3 | Green hero, two columns | Left: category badges (ಬೋರ್ಡ್ ಪರೀಕ್ಷೆಗಳು (ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ), ಕರ್ನಾಟಕ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ); `OfferBadge` ಪರೀಕ್ಷಾ ಸೀಸನ್ ಆಫರ್; h1 10ನೇ ತರಗತಿ (ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ - ಕರ್ನಾಟಕ); description (below); subject chips "ವಿಷಯಗಳು:" ವಿಜ್ಞಾನ, ಗಣಿತ, ಸಮಾಜ ವಿಜ್ಞಾನ; duration chip "12 ತಿಂಗಳು" (DB); `OfferPrice tone="dark"` + "18% ಜಿಎಸ್‌ಟಿ ಸೇರಿ · ಸೀಮಿತ ಅವಧಿ"; button ಈಗಲೇ ನೋಂದಾಯಿಸಿ. Right: same YouTube facade (DB video) |
| 4 | Free preview card | `FreePreviewCard`: ಉಚಿತ ಪೂರ್ವವೀಕ್ಷಣೆ ಲಭ್ಯ / N ಅಧ್ಯಾಯಗಳನ್ನು ಉಚಿತವಾಗಿ ಪ್ರಯತ್ನಿಸಿ / ಖರೀದಿಸುವ ಮೊದಲು ಕೋರ್ಸ್‌ನ ನಿಜವಾದ ಅನುಭವ ಪಡೆಯಿರಿ. / ಈಗ ನೋಡಿ |
| 5 | Subjects You'll Master | ನೀವು ಕರಗತ ಮಾಡಿಕೊಳ್ಳುವ ವಿಷಯಗಳು; hint: ಸಂಪೂರ್ಣ ಪಠ್ಯಕ್ರಮ ನೋಡಲು ಯಾವುದೇ ವಿಷಯದ ಮೇಲೆ ಕ್ಲಿಕ್ ಮಾಡಿ; per subject a short Kannada description; link text ಪಠ್ಯಕ್ರಮ ನೋಡಿ |
| 6 | About the Batch (offer live + `batch_info.enabled`) | `AboutTheBatch`: ಬ್ಯಾಚ್ ಬಗ್ಗೆ; ಕೋರ್ಸ್ ಮಾನ್ಯತೆ:; ಪ್ರಮುಖ ವೈಶಿಷ್ಟ್ಯ; features mapped (ಕರ್ನಾಟಕ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ ಬೋರ್ಡ್‌ನ ಸಂಪೂರ್ಣ ಪಠ್ಯಕ್ರಮ, 24/7 AI ವೈಯಕ್ತಿಕ ಶಿಕ್ಷಕ, ನಮ್ಮ AI ಶಿಕ್ಷಕರೊಂದಿಗೆ ಒಬ್ಬರಿಗೊಬ್ಬರ ಸಂವಾದಾತ್ಮಕ ಕಲಿಕೆಯ ಅವಧಿಗಳು, ತಕ್ಷಣದ ಸಂದೇಹ ಪರಿಹಾರ ಮತ್ತು ವೈಯಕ್ತಿಕ ವಿವರಣೆಗಳು, ಮಾದರಿ ಪ್ರಶ್ನೆಪತ್ರಿಕೆಗಳು, ಅಣಕು ಪರೀಕ್ಷೆಗಳು (Mock Tests), ದೈನಂದಿನ ಅಭ್ಯಾಸ ಪ್ರಶ್ನೆಗಳು (DPP), ಉಚಿತ ಡೆಮೊ ಅಧ್ಯಾಯಗಳು) |
| 7 | About This Program | ಈ ಕೋರ್ಸ್ ಬಗ್ಗೆ: Kannada translation of the course's detailed description (static, see `ABOUT_PROGRAM`) |
| 8 | What You'll Learn | ನೀವು ಏನು ಕಲಿಯುವಿರಿ: 7 points translated from the DB list |
| 9 | Course Features | ಕೋರ್ಸ್ ವೈಶಿಷ್ಟ್ಯಗಳು: ಅಧ್ಯಯನ ಸಾಮಗ್ರಿಗಳು, ಅಭ್ಯಾಸ ಪರೀಕ್ಷೆಗಳು, ಸಂದೇಹ ಪರಿಹಾರ, ಪ್ರಗತಿ ಟ್ರ್ಯಾಕಿಂಗ್ (Live Classes and Certificates left out) |
| 10 | Who Is ... For? | ಈ ಕೋರ್ಸ್ ಯಾರಿಗಾಗಿ? (the 4 audience lines the English page actually shows) |
| 11 | How Does AI Personalization Work? | AI ವೈಯಕ್ತೀಕರಣ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ? + 4 points |
| 12 | Why Choose ... Over Traditional Coaching? | ಸಾಂಪ್ರದಾಯಿಕ ಕೋಚಿಂಗ್‌ಗಿಂತ ಈ ಕೋರ್ಸ್ ಏಕೆ? (3 rows; Cost row left out) |
| 13 | (no FAQ shown for this course in English) | ಪದೇ ಪದೇ ಕೇಳಲಾಗುವ ಪ್ರಶ್ನೆಗಳು: existing Kannada FAQ, in the English FAQ card style |
| 14 | Trust strip "Backed by India's Top Educators" | Left out |
| 15 | Sticky sidebar: price card + Course Highlights | `OfferPrice align="center"`, ಈಗಲೇ ನೋಂದಾಯಿಸಿ; ಕೋರ್ಸ್ ಮುಖ್ಯಾಂಶಗಳು: ವಿಷಯಗಳು N, ಅವಧಿ 12 ತಿಂಗಳು |
| 16 | Final green CTA | ನಿಮ್ಮ ಕಲಿಕೆಯ ಪಯಣವನ್ನು ಬದಲಾಯಿಸಲು ಸಿದ್ಧರಿದ್ದೀರಾ? / 10ನೇ ತರಗತಿ (ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ - ಕರ್ನಾಟಕ) ಕೋರ್ಸ್‌ನೊಂದಿಗೆ ಕಲಿಯುತ್ತಿರುವ ವಿದ್ಯಾರ್ಥಿಗಳನ್ನು ಸೇರಿ / ಇಂದೇ ಪ್ರಾರಂಭಿಸಿ |

Hero description: "ಸುಲಭವಾಗಿ ಅರ್ಥವಾಗುವ ಪಾಠಗಳು, ಸ್ಮಾರ್ಟ್ ಅಭ್ಯಾಸ, ವೈಯಕ್ತಿಕ ಕಲಿಕೆ ಮತ್ತು ಯಾವಾಗ ಬೇಕಾದರೂ ಸಂದೇಹ ಪರಿಹರಿಸುವ ನಿಮ್ಮ AI ಶಿಕ್ಷಕರೊಂದಿಗೆ 10ನೇ ತರಗತಿ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ ಬೋರ್ಡ್ ಪರೀಕ್ಷೆಗೆ ಸಿದ್ಧರಾಗಿ. ಆತ್ಮವಿಶ್ವಾಸದಿಂದ ಕಲಿಯಿರಿ, ಜಾಣತನದಿಂದ ತಯಾರಾಗಿ."

All Enroll buttons go to `/enroll/class-10-sslc-karnataka` (English checkout). Enrolled / coming-soon button states are not reproduced (the page always shows Enroll).

## Mobile (same as English mobile layout)
Offer banner -> sticky header (back arrow to `/programs/`, course name) -> breadcrumb + English link -> video -> category badges, title, description -> free preview card -> duration chip -> horizontal subject cards (ನೋಡಿ) -> About the Batch -> About This Program (6 lines) -> What you'll learn -> Course features (2-col tiles) -> Who for -> How AI works -> FAQ -> Course highlights -> fixed bottom bar (price, ಉಳಿತಾಯ ₹X · 18% ಜಿಎಸ್‌ಟಿ ಸೇರಿ, ಈಗಲೇ ನೋಂದಾಯಿಸಿ) -> BottomNav.

## English claims not copied
- Rating, review count, student count (hidden on English too by `SHOW_COURSE_STATS = false`).
- "Backed by India's Top Educators" trust strip and "reviewed by expert educators from across India".
- "Live Classes - interactive sessions with expert instructors" and "Certificates - get certified upon completion" feature tiles.
- Coaching cost row "₹30,000–₹1,00,000/year".
- Subject descriptions' generic lines (e.g. "calculus", "psychology") replaced by SSLC-accurate Kannada summaries.

## Terms for native review
ಪರೀಕ್ಷಾ ಸೀಸನ್ ಆಫರ್, ಈಗ ಲೈವ್, ಉಳಿತಾಯ (Save), ರಿಯಾಯಿತಿ (OFF), ಮಾನ್ಯತೆ (validity), ಪೂರ್ವವೀಕ್ಷಣೆ (preview), ವೈಯಕ್ತೀಕರಣ (personalisation), ಅಣಕು ಪರೀಕ್ಷೆ (mock test), ಕರಗತ ಮಾಡಿಕೊಳ್ಳುವ (master), ಒಬ್ಬರಿಗೊಬ್ಬರ (one-to-one), ಮುಖಪುಟ / ಕೋರ್ಸ್‌ಗಳು (breadcrumb).
