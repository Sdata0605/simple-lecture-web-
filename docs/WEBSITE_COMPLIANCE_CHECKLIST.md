# Website Compliance Checklist (advertising review, Dec 2026)

Source: advertising-guidelines request covering statistics, the "Free with your own Gemini key" wording, and AI-generated teacher disclosure.
Use this list to recheck each item. Each item has a search that should return no student-facing matches.

## 1. Statistics, success claims, testimonials

- [x] Remove "50,000+ Students" count from student-facing code (course stats remain hidden via `SHOW_COURSE_STATS`).
  - Recheck: `grep -rn "50,000+ Students\|50,000+ students\|50000+" src`
- [x] Remove "4.9 Rating" from structured data (`aggregateRating` removed from `src/lib/seo/structuredData.ts`).
  - Recheck: `grep -rn "aggregateRating\|4\.9" src docs/*.md`
- [x] Remove hardcoded "4.5" rating fallback badge (`src/components/mobile/MobileCourseSections.tsx`).
  - Recheck: `grep -rn '"4.5"' src`
- [x] Remove "Top Rated" badge on the bestsellers block (`src/components/BestsellersSection.tsx`), now "Bestsellers".
  - Recheck: `grep -rn "Top Rated" src`
- [x] Remove "95% Success Rate" and "95%" success testimonial claims. Testimonials array emptied and section hidden (`src/components/TestimonialsSection.tsx`).
  - Recheck: `grep -rn "95%" src --include=*.tsx`
- [x] Remove unverifiable testimonials from the success stories page (`src/pages/SuccessStories.tsx`). Page now shows a "coming soon" note.
  - Recheck: `grep -rn "Rahul Kumar\|Priya Sharma" src`
- [x] Replace "Proven Results" heading with "Expert-Led Content" (`src/components/PromotionalSection.tsx`).
  - Recheck: `grep -rn "Proven Results" src`
- [ ] **OPEN:** "vs ₹50,000+ coaching" comparison (`PromotionalSection.tsx`) and "Traditional coaching costs ₹50,000–₹2,00,000" (`AISearchContentSection.tsx`). Not in the request list. Needs the company to confirm a source.
- [ ] **OPEN:** "India's Most Affordable AI Learning Platform" badge (`PromotionalSection.tsx`) is an unsourced superlative. Not in the request list.
- [x] **DONE:** removed `src/components/SocialProofToast.tsx` (file deleted, unmounted from `src/App.tsx`). Was: shows "X just enrolled in 10th Boards" popups and testimonial-style messages. When the enrollments query is empty it falls back to hardcoded names (`FALLBACK_ENROLLMENTS`). These are not verifiable, so they should be removed or switched off. Not in the request list, so not changed yet.
- [ ] **OPEN:** "Massive Cost Savings" heading (`PromotionalSection.tsx`). Comparative claim, not in the request list.

## 2. "Free with your own Gemini key" wording

- [x] Student-facing "free Google Gemini keys" text removed from the AI teacher gate (`src/components/learning/askAssistant/AskAIAssistant.tsx`).
  - Recheck: `grep -rn "own free\|Gemini key" src/components/learning/askAssistant`
- [x] AI teacher settings: intro line, heading, input labels and "Get a free key" link renamed (`src/components/aiteacher/AITeacherSettingsPanel.tsx`).
  - Recheck: `grep -rn "Gemini" src/components/aiteacher/AITeacherSettingsPanel.tsx` (only the internal code comment should remain)
- [x] Guide modal heading "How to Get a Free Google Gemini API Key" renamed (`src/components/aiteacher/AITeacherGuideModal.tsx`).
  - Recheck: `grep -rn "Free Google Gemini\|100% free" src/components/aiteacher`
- [x] Plan descriptions in `src/lib/aiTeacherSubscription.ts` no longer mention Gemini or "free".
  - Recheck: `grep -rn "Gemini\|free" src/lib/aiTeacherSubscription.ts`
- [x] Rate-limit notice in `src/components/aiteacher/useLiveTeacher.ts` reworded to "AI teacher key".
  - Recheck: `grep -rn "Your Gemini key" src`
- [x] **DECIDED (company):** students save their own key, so the key step stays. The copy now describes it as a key the student connects.
- [x] **DECIDED (company):** the setup is suitable for under-18 students, per the company. Not independently verified against Google's terms.

## 3. AI-generated teachers clearly identified

- [x] Homepage trust block headline "Backed by India's Top Educators" changed to "Built on Official Board Syllabi" (`src/components/TrustCredibilitySection.tsx`). Same change in `src/components/course/CourseTrustSection.tsx`.
  - Recheck: `grep -rn "Top Educators" src`
- [x] AI teacher cards carry an "AI teacher" badge (`src/pages/Educators.tsx`, already present).
- [x] Video cards show "AI-generated lecture" (`src/components/learning/RecordedVideos.tsx`, already present).
- [x] **DECIDED (company):** "Our Expert AI Teachers" stays.
- [ ] **OPEN (low):** the trust block body still says the content is "reviewed by expert educators". Not confirmed by the company yet; the company said the AI-teacher approach is not an issue.
- [x] **DECIDED (company):** the mobile app is left as it is.

## 4. Verification

- [x] TypeScript check passes: `npx tsc -p tsconfig.app.json --noEmit`.
- [x] Browser check (localhost:8080): homepage shows no 50,000 student count, no 4.9, no 95% testimonial, no "Proven Results", no "Free with your own Gemini key".
- [x] `src/pages/SuccessStories.tsx` is not routed in `App.tsx`; `/success-stories` returns 404. Changes there are harmless but have no visible effect.
- [ ] Desktop homepage did not show the trust block text in the browser check. It is still in the code (also used by the mobile home).
- [x] ESLint on changed files: 4 errors and 2 warnings, all in lines not changed here (`any` types and an empty block in `BestsellersSection.tsx` and `aiTeacherSubscription.ts`).
- [ ] Nothing committed or deployed. Review the diff before committing.
