# `/pricing` page: UI brief (design + layout spec)

Status: built on branch `feature/pricing-page` (not committed). Written 2026-12-03 against the code in this repo.

### Amendment: product owner spec changes (2026-12-03, these override the sections below)

1. **Course prices only.** No AI Teacher plans section, no add-on section and no add-on
   prices anywhere on the page. Sections are: Courses (with a "Coming soon" H3 inside it),
   and How pricing works. Open questions Q1-Q4 and Q10 no longer apply.
2. **Logged-out visitors can read the whole page.** The buy button is labelled "Buy".
   Logged-in users go to `/enroll/{slug}` (the purchase flow the course page's "Enroll Now"
   uses). Logged-out users go to `/auth?redirect=%2Fenroll%2F{slug}`, so they return to the
   purchase flow after sign-in. Free courses keep "View course" to `/course/{slug}/`.
   Pure helper: `buildBuyHref` in `src/lib/pricingPage.ts`.
3. **Restricted courses are excluded.** The query keeps `restricted_to_user_id IS NULL`
   (same as `IS NOT NULL` excluded). The helper also drops courses whose name is exactly
   "Degree" or "CBSE 10" / "CBSE Class 10" (`isExcludedFromPricing`). The degree course id
   `8a445be4-0760-4f44-8dc3-b03220c6c83b` is restricted in the 2026-09-01 migration. Its slug
   and the CBSE 10 course are not in the repo, so they are matched by name only.
4. **Coming-soon courses** (`is_coming_soon = true`) are listed in a "Coming soon" section
   under Courses, with their expected price and no buy button.

Sources read: `src/App.tsx`, `src/pages/Programs.tsx`, `src/pages/ProgramDetail.tsx`,
`src/hooks/usePaginatedCourses.ts`, `src/lib/gst.ts`, `src/lib/pricing.ts`,
`src/lib/aiTeacherSubscription.ts`, `src/lib/languageTopupConfig.ts`,
`src/components/offers/OfferComponents.tsx`, `src/components/SEO/SEOHead.tsx`,
`src/components/admin/course/CoursePricingTab.tsx`, `src/components/ui/*`,
`tailwind.config.ts`, `src/index.css`, `src/integrations/supabase/types.ts` (courses row),
`supabase/migrations/20260901000000_restrict_course_visibility.sql`.

---

## (a) Page purpose and information hierarchy

**Purpose.** One public, crawlable page where a parent or student can see what every
SimpleLecture product costs, with the GST split shown, and go straight to a course
that can be bought today. Things that cannot be bought yet still show a price, but are
clearly marked "Coming soon" and have no buy action.

**Hierarchy (top to bottom):**

1. Breadcrumb (desktop only): Home > Pricing.
2. Hero: H1 "Pricing" + one-line subtitle + GST note.
3. H2 "Courses": every active, public course, grouped by top-level category (H3 per
   group, generated from data). Inside each group, purchasable courses come first,
   then coming-soon courses.
4. H2 "AI Teacher plans": the two plans from `AI_TEACHER_PLANS`, both "Coming soon".
5. H2 "Course add-ons": AI tutoring and live-classes prices for every course that has
   them enabled, all "Coming soon".
6. H2 "How pricing works": a short static FAQ-style block (GST explanation, what
   "Coming soon" means). Static copy is fine here; it holds no prices.
7. Footer (existing `<Footer />`), mobile `<BottomNav />`.

The H2 sections 3 to 5 are always rendered in that order. Category groups inside
"Courses", course cards, and add-on rows are all generated from query results. No course
name, slug, price or category may be hardcoded.

---

## Data contract (read this before the layout)

### Courses query

New hook: `src/hooks/usePricingCourses.ts` (React Query, `queryKey: ["pricing-courses"]`,
`staleTime: 60_000`). One request, no pagination (the catalogue is small; if it grows
past ~200 courses, revisit).

```ts
supabase
  .from("courses")
  .select(`
    id, name, slug, price_inr, original_price_inr, duration_months,
    instructor_name, is_coming_soon, sequence_order, offer_active, offer_content,
    ai_tutoring_enabled, ai_tutoring_price, live_classes_enabled, live_classes_price,
    course_categories(category_id, categories(id, name, slug, parent_id, level, display_order))
  `)
  .eq("is_active", true)
  .is("restricted_to_user_id", null)   // REQUIRED, see below
  .order("sequence_order", { ascending: true, nullsFirst: false })
  .order("name", { ascending: true });
```

- `is_active = true`: same filter `usePaginatedCourses` uses.
- `restricted_to_user_id IS NULL`: RLS (migration `20260901000000`) lets a logged-in
  user see courses restricted to *them*. Without this filter, a private course would
  show on a public page for its owner. Do not rely on RLS here; filter explicitly.
- If the nested `course_categories(...categories(...))` join is awkward, make a second
  query for `categories` (`is_active = true`, the same select as `Programs.tsx`
  `["categories-list-seo"]`, and reuse that query key so it is cached) and join on the client.

### Derived fields per course (pure function, `src/lib/pricingPage.ts`)

| Derived | Rule |
|---|---|
| `status` | `is_coming_soon === true` → `"coming_soon"`; else if `price_inr` is null → `"hidden"` (do not render); else if `price_inr === 0` → `"free"`; else `"purchasable"` |
| `total` | `price_inr` (already GST-inclusive, see `gst.ts` header comment) |
| `base`, `gst` | `splitInclusiveGST(price_inr)` from `src/lib/gst.ts`. Never recompute by hand |
| `strike` | `original_price_inr` only if `original_price_inr > price_inr`, else `null` |
| `discountPct` | `calculateDiscount(original_price_inr, price_inr)` from `src/lib/pricing.ts`, only when `strike` is set |
| `durationLabel` | `duration_months` → `"1 month"` / `"N months"`; null or 0 → row omitted |
| `groupKey` | Top-level (level 1) ancestor category of the course's first category, by `display_order`. Walk `parent_id` up. No category → group "Other courses" (rendered last) |

Use `price_inr` as the price. Do **not** use `getDisplayPrice()` from `pricing.ts` for
the main price: it swaps in add-on prices when add-ons are enabled, which would show a
price students cannot actually pay today. Do not use `regular_price_inr` or
`offer_price_inr` for display either; `price_inr` is what checkout charges.

A course that is in several categories is shown **once**, under its first group
(lowest `display_order`). It must not be listed twice.

### AI Teacher plans

Use `useAITeacherSubscription().plans` (it pulls the live prices from
`ai_settings.ai_teacher_1to1_config.plan_pricing` and falls back to 500 / 1000).
Render `Object.values(plans)`, so a plan added to `AI_TEACHER_PLANS` later shows up
without a page change. Only read `plans`. Do not call `subscribe` and do not show
subscription state.

Both plans have `name: "Plus Plan"`. To tell them apart, the card title is
`plan.keyTitle` ("Your Own API Key" / "Admin Managed AI Key") and `plan.name` is shown as a
small eyebrow above it. See open question Q3.

### Add-ons

From the same courses result: a row for each course where `ai_tutoring_enabled` and
`ai_tutoring_price > 0`, and one for each where `live_classes_enabled` and
`live_classes_price > 0`. If both are disabled for every course, the section shows its
empty state (see (e)).

### Language top-up

Not shown at all. `SHOW_LANGUAGE_TOPUP_BUTTONS` is `false` and the pricing is not
GST-finalised. Do not render `language_topup_price` / `language_topup_original_price`
anywhere on this page, not even as "Coming soon". If the flag is flipped later, that is
a separate change.

---

## (b) Section-by-section layout with wireframes

Page shell (same as `Programs.tsx` desktop):

```tsx
<SEOHead ... />
<SmartHeader />
<main className="min-h-screen bg-background">
  ...sections...
</main>
<Footer />
{isMobile && <BottomNav />}   // and add pb-24 to <main> on mobile
```

All sections use `container mx-auto px-4`. Section vertical rhythm: `py-8 md:py-12`,
with `border-t` between H2 sections.

### Desktop (≥ 1024px, `lg:`)

```
+--------------------------------------------------------------------------+
| SmartHeader                                                              |
+--------------------------------------------------------------------------+
| bg-muted/30 border-b:  [home] Home  >  Pricing                           |
+--------------------------------------------------------------------------+
| bg-gradient-to-br from-primary/10 via-primary/5 to-background            |
|   H1  Pricing                                                            |
|   Transparent prices for every SimpleLecture course and plan.            |
|   (i) All course prices include 18% GST. Base price and GST shown.       |
|   Jump to:  [Courses] [AI Teacher plans] [Course add-ons]   (anchor pills)|
+--------------------------------------------------------------------------+
| H2  Courses                                     12 available · 3 soon    |
|                                                                          |
|   H3  Board Exams                                                        |
|   +----------------+ +----------------+ +----------------+               |
|   | Course card    | | Course card    | | Coming-soon    |               |
|   | (purchasable)  | | (purchasable)  | | card           |               |
|   +----------------+ +----------------+ +----------------+               |
|                                                                          |
|   H3  Entrance Exams                                                     |
|   +----------------+ +----------------+                                  |
|   | ...            | | ...            |                                  |
|   +----------------+ +----------------+                                  |
|                                                                          |
|   [ Compare all courses (table) v ]   <- Collapsible, closed by default  |
|   | Course | Duration | Base | GST 18% | Total | Status |               |
+--------------------------------------------------------------------------+
| H2  AI Teacher plans                                   [Coming soon]     |
|   +---------------------------+  +---------------------------+           |
|   | Plan card (coming soon)   |  | Plan card (coming soon)   |           |
|   +---------------------------+  +---------------------------+           |
+--------------------------------------------------------------------------+
| H2  Course add-ons                                     [Coming soon]     |
|   +------------------------------------------------------------------+   |
|   | Course              | AI tutoring          | Live classes        |   |
|   | Class 10 SSLC ...   | ₹2,000  Coming soon  | —                   |   |
|   +------------------------------------------------------------------+   |
+--------------------------------------------------------------------------+
| H2  How pricing works   (Accordion: 3-4 Q&As)                            |
+--------------------------------------------------------------------------+
| Footer                                                                   |
+--------------------------------------------------------------------------+
```

Grids:
- Course cards: `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6`
  (3 columns, not 4 like Programs: the breakdown needs width).
- AI Teacher plans: `grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 max-w-4xl`.
- Add-ons: shadcn `Table` at `md:` and up.

### Mobile (< 768px, `useIsMobile()`)

```
+-----------------------------+
| SmartHeader                 |
+-----------------------------+
| H1 Pricing                  |
| All prices incl. 18% GST.   |
| [Courses][AI Teacher][Add-] |  <- horizontally scrollable pills
+-----------------------------+
| H2 Courses                  |
| H3 Board Exams              |
| +-------------------------+ |
| | Course name (2 lines)   | |
| | by Instructor · 12 mo   | |
| | ₹2,950  ~₹3,999~  -26%  | |
| | incl. 18% GST           | |
| | Base ₹2,500 · GST ₹450  | |
| | [  Buy / View course  ] | |  <- full-width button
| +-------------------------+ |
| +-------------------------+ |
| | Course name  [Coming    | |
| |               soon]     | |
| | ₹1,999 (muted)          | |
| | Base ₹1,694 · GST ₹305  | |
| | Not open for purchase   | |
| +-------------------------+ |
+-----------------------------+
| H2 AI Teacher plans         |
| (stacked plan cards)        |
+-----------------------------+
| H2 Course add-ons           |
| (one Card per course, two   |
|  label/value rows inside)   |
+-----------------------------+
| H2 How pricing works        |
+-----------------------------+
| Footer                      |
| BottomNav (fixed)           |
+-----------------------------+
```

Mobile rules:
- Single column, `space-y-3`, `px-4`.
- No breadcrumb (same as Programs: `hidden md:block`).
- The "Compare all courses" table is **not** rendered below `md`; cards are enough.
- Add-ons render as cards, not a table (a 3-column table does not fit 360px).
- Jump pills use `ScrollArea` + `ScrollBar orientation="horizontal"` (as in Programs).

---

## (c) Card anatomy

### Purchasable course card: `PricingCourseCard`

Whole card is **not** a link. Only the button navigates, which keeps the breakdown text
selectable and gives one clear tab stop.

Order, top to bottom:

| # | Element | Content / rule | Styling |
|---|---|---|---|
| 1 | Badges row (optional) | `OfferBadge course={course}` if offer is live; discount pill `"{discountPct}% off"` if `strike` set | `Badge` (`variant="secondary"`); offer badge as-is |
| 2 | Title (H3 or H4, see (h)) | `course.name`, `line-clamp-2` | `font-semibold text-lg` (mobile `text-base`) |
| 3 | Meta line | `by {instructor_name}` if present · `{durationLabel}` if present. Join with ` · `. Omit the whole line if both are missing | `text-sm text-muted-foreground`, `Clock` icon before duration |
| 4 | Price block | See (d) | |
| 5 | Button | Label **"Buy / View course"**, `<Link to={`/course/${slug}/`}>` via `Button asChild`, `className="w-full"` | `Button` default variant (primary) |

Free course (`status === "free"`): same card. The price block shows **"Free"**
(`font-bold text-success`) with no breakdown and no strike price. The button label is
**"View course"**.

Trailing slash: `Programs.tsx` links to `/course/${slug}/`. Use the same form.

### Coming-soon card: `PricingComingSoonCard`

Used for `is_coming_soon` courses **and** for AI Teacher plans (with plan-specific
fields).

| # | Element | Content / rule | Styling |
|---|---|---|---|
| 1 | Status badge | **"Coming soon"** (always, top-right of card header) | `Badge` with `className="bg-warning text-foreground hover:bg-warning"` (same amber as the `bg-amber-500` used in Programs / ProgramDetail, but via the token; dark text for contrast, see (g)) |
| 2 | Eyebrow (plans only) | `plan.name` ("Plus Plan") | `text-xs uppercase tracking-wide text-muted-foreground` |
| 3 | Title | course: `name`; plan: `plan.keyTitle` | `font-semibold text-lg` |
| 4 | Meta / tagline | course: same meta line as above; plan: `plan.tagline` | `text-sm text-muted-foreground` |
| 5 | Price block | Same structure as (d), but the total is `text-muted-foreground` not `text-primary`, and prefixed by the label **"Expected price"** | |
| 6 | Feature list (plans only) | First 4 of `plan.features`, `CheckCircle` icon, `text-sm`. A "+N more" line if there are more | |
| 7 | Footer note | **"Not open for purchase yet"** | `text-sm text-muted-foreground`, no button |

Card container: `Card` with `className="h-full border-dashed bg-card/60"` so the
dashed border signals "not available" even without colour.

No button, no link, no "Notify me" in v1 (see Q6). The card must not be clickable.

### Add-on row: `PricingAddOnRow`

Desktop table columns: **Course** (name, plain text, not a link) | **AI tutoring** | **Live classes**.
Each price cell: `formatPriceINR(price)` + `Badge` "Coming soon". If the add-on is
disabled for that course, show an em dash `—` with `aria-label="Not offered"`.
Mobile: one `Card` per course, title = course name, then two label/value rows.

Add-on prices are **not** split into base + GST until Q2 is answered. Show the plain
amount with the caption "GST treatment to be confirmed" under the section H2.

---

## (d) Price breakdown presentation

`PriceBreakdown` component, props `{ total: number; strike?: number | null; tone?: "default" | "muted"; showBreakdown?: boolean }`.

```
₹2,950   ₹3,999      <- total: text-2xl font-bold text-primary (muted tone: text-muted-foreground)
                         strike: text-sm line-through text-muted-foreground
incl. 18% GST            <- text-xs text-muted-foreground
─────────────────────    <- Separator
Base price      ₹2,500   <- text-sm, label muted, value tabular-nums text-right
GST (18%)       ₹450
Total           ₹2,950   <- text-sm font-semibold
```

Rules:
- All amounts via `formatPriceINR()` from `src/lib/pricing.ts` (gives `₹` + `en-IN`
  grouping, e.g. `₹1,23,456`). Do not use `toLocaleString()` without a locale
  (ProgramDetail line 556 does this; do not copy it).
- `base`/`gst` come only from `splitInclusiveGST(total)`. They always add up exactly to
  `total` because GST is `total - base`.
- The strike price is the *original GST-inclusive* price; do not split it.
- Breakdown rows are a `<dl>` (`dt` label / `dd` value) in a `grid grid-cols-[1fr_auto] gap-x-4 gap-y-1`.
- Values use `tabular-nums` so the rupee columns line up across cards.
- `showBreakdown` is false for Free courses and for add-ons (until Q2) and for AI
  Teacher plans (until Q1). When false, render only the total line, with a caption
  instead of "incl. 18% GST":
  - plans: "GST details to be confirmed"
  - add-ons: covered by the section caption.
- Promo codes are **not** applied on this page (`getCoursePriceBreakdown` takes a promo;
  pass none). Promo prices are a checkout concern.

The optional "Compare all courses" table (desktop) has columns:
Course | Duration | Base price | GST (18%) | Total (incl. GST) | Status. Status is the
"Coming soon" badge or a small `Link` "View" to `/course/{slug}/`. Right-align all
number columns.

---

## (e) States

| State | Where | What to render |
|---|---|---|
| **Loading** | Courses section | H2 stays visible. Below it, 6 skeleton cards in the same grid: `Card` with `Skeleton h-6 w-3/4`, `h-4 w-1/2`, `h-8 w-1/3`, three `h-4 w-full` rows, `h-10 w-full` button. Mobile: 3 skeletons. `aria-busy="true"` on the section |
| **Loading** | Add-ons | Two `Skeleton h-12 w-full` rows (add-ons come from the same query) |
| **Loading** | AI Teacher plans | No skeleton: `plans` is available synchronously (defaults), live prices replace them when fetched. Prices may change from 500/1000 to the DB values once, which is expected |
| **Empty** | Courses (query ok, 0 rows after filters) | `Card className="p-8 text-center"`: title **"No courses available right now"**, text "New courses are added regularly. Check back soon.", `Button variant="outline" asChild` → `/programs/` "Browse programs". The H2 stays |
| **Empty group** | A category with no renderable courses | Do not render that H3 group at all (groups come from courses, so this only happens if all are `hidden`) |
| **No purchasable course but some coming soon** | Courses | Render coming-soon cards normally, and above them an `Alert`: "No courses are open for purchase right now. The courses below are coming soon." |
| **Empty** | Add-ons (no course has an add-on enabled) | Hide the table, show `text-sm text-muted-foreground`: "No add-ons are listed yet." Keep the H2 so the anchor still works |
| **Error** | Courses query fails | `Alert variant="destructive"` with `AlertTitle` "Couldn't load prices" and `AlertDescription` "Please check your connection and try again." + `Button variant="outline" size="sm"` **"Try again"** calling `refetch()`. Add-ons section shows the same short message without its own retry. AI Teacher and "How pricing works" still render |
| **Error** | AI Teacher pricing fetch fails | Silent; the hook already falls back to 500/1000. No UI change |
| **Partial data** | Course missing instructor / duration | Omit that part of the meta line (see (c)). Never print "null", "0 months", or "Expert Instructor" (Programs uses that fallback; do not on this page, it is not true) |

---

## (f) Component list

### Existing components to reuse

| UI element | Component |
|---|---|
| SEO tags | `SEOHead` from `@/components/SEO` |
| Header / footer / mobile nav | `SmartHeader`, `Footer`, `BottomNav` (`@/components/mobile/BottomNav`) |
| Cards | `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` (`ui/card`) |
| "Coming soon", discount, status pills | `Badge` (`ui/badge`) |
| Buy / retry / browse buttons | `Button` (`ui/button`), with `asChild` + `Link` |
| Breakdown divider | `Separator` (`ui/separator`) |
| Compare table, add-ons table | `Table`, `TableHeader`, `TableRow`, `TableHead`, `TableBody`, `TableCell`, `TableCaption` (`ui/table`) |
| "Compare all courses" toggle | `Collapsible`, `CollapsibleTrigger`, `CollapsibleContent` (`ui/collapsible`) |
| Loading | `Skeleton` (`ui/skeleton`) |
| Error / info banners | `Alert`, `AlertTitle`, `AlertDescription` (`ui/alert`) |
| Mobile jump pills | `ScrollArea`, `ScrollBar` (`ui/scroll-area`) |
| "How pricing works" | `Accordion`, `AccordionItem`, `AccordionTrigger`, `AccordionContent` (`ui/accordion`) |
| Breadcrumb | Copy the inline breadcrumb markup from `Programs.tsx` (lines ~545-598) or use `ui/breadcrumb`; either is fine, be consistent with Programs |
| Offer badge | `OfferBadge` from `@/components/offers/OfferComponents` |
| Icons | `lucide-react`: `Home`, `ChevronRight`, `Clock`, `User`, `CheckCircle`, `Info`, `IndianRupee`, `RefreshCw` |
| Money formatting | `formatPriceINR`, `calculateDiscount` (`@/lib/pricing`) |
| GST split | `splitInclusiveGST`, `GST_RATE` (`@/lib/gst`) |
| AI Teacher plans | `useAITeacherSubscription().plans` (`@/lib/aiTeacherSubscription`) |
| Mobile switch | `useIsMobile` (`@/hooks/use-mobile`) |

### New files

| File | Purpose |
|---|---|
| `src/pages/Pricing.tsx` | Page. Composes sections, SEO, shell |
| `src/hooks/usePricingCourses.ts` | The courses query in "Data contract" |
| `src/lib/pricingPage.ts` | Pure helpers: `deriveCoursePricing(course)`, `groupCoursesByTopCategory(courses, categories)`, `formatDuration(months)`, `collectAddOns(courses)`. Unit-test these (Vitest is set up: `vitest.config.ts`) |
| `src/components/pricing/PricingHero.tsx` | H1, subtitle, GST note, jump pills |
| `src/components/pricing/PricingSection.tsx` | Wrapper: `<section id aria-labelledby>` + H2 + optional right-side count / badge + children |
| `src/components/pricing/PriceBreakdown.tsx` | (d) |
| `src/components/pricing/PricingCourseCard.tsx` | Purchasable / free course card |
| `src/components/pricing/PricingComingSoonCard.tsx` | Coming-soon course or plan card |
| `src/components/pricing/CourseGroup.tsx` | H3 + grid for one category group |
| `src/components/pricing/CoursePriceTable.tsx` | Desktop "Compare all courses" table |
| `src/components/pricing/AiTeacherPlansSection.tsx` | Maps `plans` → `PricingComingSoonCard` |
| `src/components/pricing/AddOnsSection.tsx` | Table (desktop) / cards (mobile) of `PricingAddOnRow` |
| `src/components/pricing/PricingSkeleton.tsx` | Loading cards |
| `src/components/pricing/PricingFaq.tsx` | "How pricing works" accordion (static copy) |

### Routing

In `src/App.tsx`, with the other lazy pages:

```ts
const Pricing = lazyWithRetry(() => import("./pages/Pricing"));
...
<Route path="/pricing" element={<Pricing />} />
```

Put the route next to `/programs`. The page is public: no auth guard, no
`RouteNoIndex`. Also add `/pricing` to the sitemap source if there is a static list
(check `scripts/` / `public/sitemap*.xml`), and a "Pricing" link in `Footer` (optional,
see Q8).

---

## (g) Design tokens to reuse

All from `src/index.css` (`:root` and `.dark`) via `tailwind.config.ts`. Use the
Tailwind token classes; no hex values and no new CSS variables.

| Token | Light value | Use on this page |
|---|---|---|
| `bg-background` | `hsl(122 33% 90%)` pale green | Page background |
| `text-foreground` | `hsl(158 62% 14%)` deep green | Body text |
| `bg-card` | `hsl(115 35% 94%)` | Cards |
| `text-primary` / `bg-primary` | `hsl(158 62% 14%)` | Purchasable total price, Buy button |
| `text-primary-foreground` | `hsl(115 35% 94%)` | Button text |
| `bg-accent` / `ring` | `hsl(152 56% 27%)` | Focus rings (comes with shadcn) |
| `text-muted-foreground` | `hsl(158 25% 30%)` | Captions, labels, strike price, coming-soon total |
| `bg-muted/30` | | Breadcrumb bar (as Programs) |
| `bg-warning text-foreground` | `hsl(38 92% 50%)` / deep green | "Coming soon" badge |
| `text-success` | `hsl(152 56% 35%)` | "Free", discount pill text |
| `bg-destructive` | | Error alert only |
| `border` | `hsl(122 22% 80%)` | Card borders, table rules |
| `rounded-lg` | `--radius: 0.75rem` | Cards (default in `Card`) |
| `shadow-sm` → `hover:shadow-lg` | | Purchasable card hover (as Programs). No hover lift on coming-soon cards |
| Hero gradient | `bg-gradient-to-br from-primary/10 via-primary/5 to-background` | Exactly as Programs hero |

Dark mode tokens exist (`.dark`); using the classes above gives dark mode for free.
Note: `text-warning-foreground` is white on amber, which is about 2.2:1. That fails
WCAG AA for normal text. Use `bg-warning text-foreground` (deep green on amber) for the
badge instead. See (h).

Typography (no custom font family is configured; the app uses the Tailwind default
sans stack):

| Element | Classes (match Programs) |
|---|---|
| H1 | `text-2xl md:text-4xl font-bold mb-2` |
| Hero subtitle | `text-sm md:text-base text-muted-foreground` |
| H2 | `text-xl md:text-2xl font-semibold` |
| H3 (category group) | `text-lg font-semibold mb-3 md:mb-4` |
| Card title | `font-semibold text-base md:text-lg line-clamp-2` |
| Meta / captions | `text-sm text-muted-foreground`; micro captions `text-xs` |
| Total price | `text-2xl font-bold` |
| Breakdown rows | `text-sm tabular-nums` |

Spacing: `container mx-auto px-4`; sections `py-8 md:py-12`; card padding
`p-4 md:p-6` (`CardContent`); grid gaps `gap-4 md:gap-6`; inside cards `space-y-3`.

---

## (h) Accessibility notes

- Exactly one `<h1>` ("Pricing"). H2 per section, H3 per category group. Course card
  titles are H3 when the section has no groups, H4 inside a group. Do not use
  `CardTitle`'s default element without checking: in this repo's `ui/card` it renders
  an `h3`. Pass the correct level or use a plain heading.
- Each section: `<section id="courses" aria-labelledby="courses-heading">`, IDs
  `courses`, `ai-teacher-plans`, `course-add-ons`, `how-pricing-works`. Jump pills are
  plain `<a href="#courses">` links.
- Buy button accessible name must be unique per course:
  `aria-label={`Buy or view ${course.name}`}` (visible text stays "Buy / View course").
- Strike-through price: wrap it as `<s><span className="sr-only">Original price </span>₹3,999</s>`,
  and add `<span className="sr-only">Current price </span>` before the total.
  Screen readers do not announce line-through on their own.
- "Coming soon" must be text, not colour only (badge text + dashed border + "Not open
  for purchase yet" line).
- Coming-soon cards have no interactive element and no `tabIndex`. Do not wrap them
  in `<Link>`.
- Breakdown as `<dl>` so label/value pairs are announced together.
- Tables: real `<th scope="col">`, a `TableCaption` ("All course prices, including
  18% GST"), first column cells as `<th scope="row">`.
- Loading: `aria-busy="true"` on the section, skeletons `aria-hidden="true"`, plus a
  `<span className="sr-only" role="status">Loading prices…</span>`.
- Error alert: `role="alert"` (shadcn `Alert` already sets it).
- Contrast: badge colours as noted in (g). Muted text on `bg-card` is about 7:1, fine.
- Touch targets: buttons are at least 44px tall on mobile (`h-11` or `size="lg"` below `md`).
- Respect `prefers-reduced-motion`: no `hover:scale-*` on this page (Programs uses
  `hover:scale-[1.02]`; leave it out here, shadow change only).

---

## (i) What must NOT be shown

1. No Buy / Enroll / Add-to-cart / Subscribe button, and no link to `/enroll`,
   `/checkout` or the course page, on any coming-soon item: `is_coming_soon` courses,
   AI Teacher plans, add-ons.
2. No made-up or placeholder prices. If `price_inr` is null, the course is not
   rendered. If an add-on is enabled but its price is null or 0, that cell shows `—`.
   Do **not** fall back to the admin form's default of 2000
   (`CoursePricingTab.tsx` uses `|| 2000` as an input default; that is not a real price).
3. No courses with `is_active = false` or with `restricted_to_user_id` set.
4. No language top-up prices (flag is off, GST not finalised).
5. No GST split for AI Teacher plans or add-ons until Q1 / Q2 are answered. Do not
   label them "incl. GST".
6. No `getDisplayPrice()` combined "AI Tutoring + Live Classes" price as the course
   price.
7. No promo-code prices, "limited time" countdowns, or `offer_content` marketing text
   beyond the existing `OfferBadge`.
8. No hardcoded course names, slugs, category names or prices in the page or
   components. Hardcoded copy is limited to headings, labels and the FAQ.
9. No subscription state or "Your plan" UI for AI Teacher, and no calls to
   `subscribe()` / `recordSubscriptionInDb()` from this page.
10. No "Expert Instructor" fallback text, no "0 months".
11. No duplicate listing of a course that sits in several categories.

---

## SEO

```tsx
<SEOHead
  title="Pricing: Course Fees incl. GST"          // SEOHead appends " | SimpleLecture"
  description="See SimpleLecture course fees with the base price and 18% GST shown for every course, plus upcoming AI Teacher plans and add-ons."
  canonicalUrl="https://simplelecture.com/pricing"
  ogImage={DEFAULT_OG_IMAGE}                       // from @/lib/seo/constants
  structuredData={...}
/>
```

- Resulting `<title>`: "Pricing: Course Fees incl. GST | SimpleLecture" (47 chars).
- Description is 150 characters or fewer. Keep it static, so no course names that may go stale.
- Structured data: `generateBreadcrumbSchema([{Home}, {Pricing}])` and, once courses
  load, `generateCollectionPageSchema("Course pricing", canonical, description,
  purchasableCourses.map(c => ({ name: c.name, url: `https://simplelecture.com/course/${c.slug}` })))`,
  both from `@/lib/seo/structuredData`, combined in an `@graph` as `Programs.tsx` does.
  Do not emit `Offer` / `Product` price schema for coming-soon items.
- Headings: one H1 "Pricing"; H2 "Courses", "AI Teacher plans", "Course add-ons",
  "How pricing works".
- Prices are rendered as real text (not images), so crawlers can read them.

---

## (j) Open questions for the product owner

Defaults the developer should use until each question is answered are in brackets.

1. **Are AI Teacher plan prices (₹500 / ₹1,000) GST-inclusive?** If yes we show the
   same base + GST split as courses; if no, we show "+ 18% GST" and the computed total.
   [Default: show the amount only, caption "GST details to be confirmed".]
2. **Are add-on prices (`ai_tutoring_price`, `live_classes_price`) GST-inclusive?** The
   admin form labels only the course price as "incl. GST". [Default: plain amount, no split.]
3. **What is the billing period for AI Teacher plans** (one-time, per month, per year)?
   The code stores a single `price` with no period. [Default: no period shown.]
4. **Both AI Teacher plans are named "Plus Plan".** Should they get distinct public
   names (e.g. "Plus: Own key" / "Plus: Managed")? [Default: eyebrow "Plus Plan", title from `keyTitle`.]
5. **What should "Buy / View course" do for logged-out users?** Option A: go to the
   course page `/course/{slug}/` like everyone else (the course page's "Enroll Now"
   then handles login). Option B: go to `/auth?redirect=/enroll/{slug}`. [Default: A,
   same link for everyone.]
6. **Should coming-soon courses get the existing "Notify me" button**
   (`NotifyMeButton`, used on ProgramDetail)? It is not a buy action but it is an
   action. [Default: no button.]
7. **Should already-enrolled students see "Enrolled" instead of "Buy"** on this page?
   That needs `useEnrolledCourseIds()`. [Default: no; the course page already handles it.]
8. **Should Free courses (`price_inr = 0`) be listed** on a pricing page? [Default: yes, shown as "Free".]
9. **Grouping:** by top-level category (as specified) or one flat list sorted by
   `sequence_order`? [Default: grouped.]
10. **Should the add-ons section show every course's add-ons**, or one generic
    "from ₹X" line per add-on type? With many courses the table gets long. [Default: per course.]
11. **Should `/pricing` be linked from the header nav, the footer, or both?** [Default: footer only.]
12. **Is the AI Teacher pricing row in `ai_settings` readable by logged-out visitors**
    (RLS)? If not, anonymous visitors always see the 500/1000 fallback even if admin
    changed it. Needs a check by someone with DB access. [Default: accept the fallback.]
