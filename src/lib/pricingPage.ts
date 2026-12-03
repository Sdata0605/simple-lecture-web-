/**
 * Pure helpers for the public /pricing page.
 *
 * Prices come from `courses.price_inr`, which is the GST-inclusive amount the
 * student pays. Never use getDisplayPrice() here, and never invent a price.
 */

import { splitInclusiveGST, type GstBreakdown } from "@/lib/gst";
import { calculateDiscount } from "@/lib/pricing";

export interface PricingCategory {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  level: number | null;
  display_order: number | null;
}

/** One row from the `courses` query in usePricingCourses. */
export interface PricingCourseRow {
  id: string;
  name: string;
  slug: string;
  price_inr: number | null;
  original_price_inr: number | null;
  duration_months: number | null;
  instructor_name: string | null;
  is_coming_soon: boolean | null;
  sequence_order: number | null;
  offer_active: boolean | null;
  offer_content: unknown;
  ai_tutoring_enabled: boolean | null;
  ai_tutoring_price: number | null;
  live_classes_enabled: boolean | null;
  live_classes_price: number | null;
  course_categories?: { category_id: string; categories: PricingCategory | null }[] | null;
}

export type PricingCourseStatus = "purchasable" | "free" | "coming_soon";

export interface PricingCourse {
  id: string;
  name: string;
  slug: string;
  status: PricingCourseStatus;
  /** GST-inclusive price (price_inr). Null only for hidden courses, which are never returned. */
  total: number;
  base: GstBreakdown["base"];
  gst: GstBreakdown["gst"];
  /** Original GST-inclusive price, only when it is higher than `total`. */
  strike: number | null;
  discountPct: number | null;
  durationLabel: string | null;
  instructor: string | null;
  offer_active: boolean | null;
  offer_content: unknown;
  sequence_order: number | null;
}

export interface CourseGroup {
  key: string;
  name: string;
  isOther: boolean;
  courses: PricingCourse[];
}

/**
 * Courses that must never appear on /pricing, even if the query returns them.
 * Matched on exact (case-insensitive) name, because the slugs are not in the repo.
 * The restricted_to_user_id filter in usePricingCourses is the primary guard.
 */
const EXCLUDED_COURSE_NAMES: RegExp[] = [
  /^\s*degree\s*$/i,
  /^\s*cbse\s*(class\s*)?10\b/i,
];

export function isExcludedFromPricing(course: { name: string; slug: string }): boolean {
  return EXCLUDED_COURSE_NAMES.some((re) => re.test(course.name));
}

/**
 * Where the "Buy" button goes. Logged-out visitors go to sign-in and come back to the
 * course's purchase flow (/enroll/{slug}); logged-in users go straight there.
 * Free courses are not bought, so they always link to the public course page.
 */
export function buildBuyHref(slug: string, isAuthenticated: boolean, isFree = false): string {
  if (isFree) return `/course/${slug}/`;
  const enrollPath = `/enroll/${slug}`;
  if (isAuthenticated) return enrollPath;
  return `/auth?redirect=${encodeURIComponent(enrollPath)}`;
}

/** Human duration: 1 → "1 month", N → "N months". Null/0/invalid → null (omit the row). */
export function formatDuration(months: number | null | undefined): string | null {
  const n = Number(months);
  if (!Number.isFinite(n) || n <= 0) return null;
  const whole = Math.round(n);
  return whole === 1 ? "1 month" : `${whole} months`;
}

/**
 * Derive the display fields for one course.
 * Returns null when the course must not be rendered (price_inr is null, so there is
 * no real price to show; this includes coming-soon courses without a price).
 */
export function deriveCoursePricing(course: PricingCourseRow): PricingCourse | null {
  if (course.price_inr === null || course.price_inr === undefined) return null;
  if (isExcludedFromPricing(course)) return null;
  const total = Math.max(0, Math.round(Number(course.price_inr) || 0));
  const original = Number(course.original_price_inr) || 0;

  const status: PricingCourseStatus = course.is_coming_soon === true
    ? "coming_soon"
    : total === 0
      ? "free"
      : "purchasable";

  const split = splitInclusiveGST(total);
  const hasStrike = original > total;

  return {
    id: course.id,
    name: course.name,
    slug: course.slug,
    status,
    total: split.total,
    base: split.base,
    gst: split.gst,
    strike: hasStrike ? original : null,
    discountPct: hasStrike ? calculateDiscount(original, total) : null,
    durationLabel: formatDuration(course.duration_months),
    instructor: course.instructor_name?.trim() ? course.instructor_name.trim() : null,
    offer_active: course.offer_active,
    offer_content: course.offer_content,
    sequence_order: course.sequence_order,
  };
}

const OTHER_KEY = "__other__";

/**
 * Walk parent_id up to the top-level (root) category.
 * Returns null if the chain leads to a category that is not in `byId` (inactive or missing).
 */
function topAncestor(
  category: PricingCategory,
  byId: Map<string, PricingCategory>,
): PricingCategory | null {
  let current: PricingCategory = category;
  const seen = new Set<string>();
  while (current.parent_id) {
    if (seen.has(current.id)) return null; // guard against cycles
    seen.add(current.id);
    const parent = byId.get(current.parent_id);
    if (!parent) return null;
    current = parent;
  }
  return current;
}

/**
 * Group courses by the top-level ancestor of their first category.
 *
 * - A course with several categories is listed once, under the group whose top-level
 *   category has the lowest display_order.
 * - Input order (sequence_order, name) is kept within each group.
 * - Courses without a usable category go to "Other courses", which is always last.
 * - Empty groups are dropped.
 * Pass only purchasable and free courses here; coming-soon courses have their own section.
 */
export function groupCoursesByTopCategory(
  courses: PricingCourse[],
  courseCategories: Map<string, PricingCategory[]>,
  categories: PricingCategory[],
): CourseGroup[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const groups = new Map<string, CourseGroup & { order: number }>();

  const ensureGroup = (key: string, name: string, order: number) => {
    let g = groups.get(key);
    if (!g) {
      g = { key, name, isOther: key === OTHER_KEY, courses: [], order };
      groups.set(key, g);
    }
    return g;
  };

  for (const course of courses) {
    const linked = courseCategories.get(course.id) ?? [];
    let best: { top: PricingCategory } | null = null;
    for (const candidate of linked) {
      const cat = byId.get(candidate.id);
      if (!cat) continue;
      const top = topAncestor(cat, byId);
      if (!top) continue;
      const topOrder = top.display_order ?? Number.MAX_SAFE_INTEGER;
      const bestOrder = best ? (best.top.display_order ?? Number.MAX_SAFE_INTEGER) : Infinity;
      if (!best || topOrder < bestOrder) best = { top };
    }

    if (best) {
      ensureGroup(best.top.id, best.top.name, best.top.display_order ?? Number.MAX_SAFE_INTEGER)
        .courses.push(course);
    } else {
      ensureGroup(OTHER_KEY, "Other courses", Number.MAX_SAFE_INTEGER + 1).courses.push(course);
    }
  }

  return [...groups.values()]
    .filter((g) => g.courses.length > 0)
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name))
    .map(({ order: _order, ...g }) => g);
}

/** Build the course-id → categories map that groupCoursesByTopCategory expects. */
export function buildCourseCategoryMap(rows: PricingCourseRow[]): Map<string, PricingCategory[]> {
  const map = new Map<string, PricingCategory[]>();
  for (const row of rows) {
    const cats = (row.course_categories ?? [])
      .map((link) => link.categories)
      .filter((c): c is PricingCategory => Boolean(c));
    map.set(row.id, cats);
  }
  return map;
}
