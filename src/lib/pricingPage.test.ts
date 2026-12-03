import { describe, it, expect } from "vitest";
import {
  buildBuyHref,
  buildCourseCategoryMap,
  deriveCoursePricing,
  formatDuration,
  groupCoursesByTopCategory,
  isExcludedFromPricing,
  type PricingCategory,
  type PricingCourseRow,
} from "./pricingPage";

const baseRow = (overrides: Partial<PricingCourseRow> = {}): PricingCourseRow => ({
  id: "c1",
  name: "Course",
  slug: "course",
  price_inr: 2950,
  original_price_inr: null,
  duration_months: 12,
  instructor_name: "Asha",
  is_coming_soon: false,
  sequence_order: 1,
  offer_active: false,
  offer_content: null,
  ai_tutoring_enabled: false,
  ai_tutoring_price: null,
  live_classes_enabled: false,
  live_classes_price: null,
  course_categories: [],
  ...overrides,
});

const cat = (
  id: string,
  name: string,
  parent_id: string | null,
  display_order: number,
): PricingCategory => ({
  id,
  name,
  slug: id,
  parent_id,
  level: parent_id ? 2 : 1,
  display_order,
});

describe("formatDuration", () => {
  it("uses singular for one month and plural otherwise", () => {
    expect(formatDuration(1)).toBe("1 month");
    expect(formatDuration(12)).toBe("12 months");
  });

  it("returns null for null, zero, negative or invalid values", () => {
    expect(formatDuration(null)).toBeNull();
    expect(formatDuration(undefined)).toBeNull();
    expect(formatDuration(0)).toBeNull();
    expect(formatDuration(-3)).toBeNull();
    expect(formatDuration(Number.NaN)).toBeNull();
  });
});

describe("deriveCoursePricing", () => {
  it("returns null when price_inr is null (never show a placeholder)", () => {
    expect(deriveCoursePricing(baseRow({ price_inr: null }))).toBeNull();
    expect(deriveCoursePricing(baseRow({ price_inr: null, is_coming_soon: true }))).toBeNull();
  });

  it("splits the GST-inclusive price with splitInclusiveGST", () => {
    const d = deriveCoursePricing(baseRow({ price_inr: 2950 }));
    expect(d).toMatchObject({ total: 2950, base: 2500, gst: 450, status: "purchasable" });
    expect(d!.base + d!.gst).toBe(d!.total);
  });

  it("marks zero-priced courses as free and coming-soon courses as coming_soon", () => {
    expect(deriveCoursePricing(baseRow({ price_inr: 0 }))?.status).toBe("free");
    expect(deriveCoursePricing(baseRow({ is_coming_soon: true }))?.status).toBe("coming_soon");
  });

  it("keeps the strike price only when it is higher than the price, with a discount percent", () => {
    const d = deriveCoursePricing(baseRow({ price_inr: 2950, original_price_inr: 3999 }));
    expect(d!.strike).toBe(3999);
    expect(d!.discountPct).toBe(26);

    const none = deriveCoursePricing(baseRow({ price_inr: 2950, original_price_inr: 2950 }));
    expect(none!.strike).toBeNull();
    expect(none!.discountPct).toBeNull();
  });

  it("omits instructor and duration when missing or zero", () => {
    const d = deriveCoursePricing(baseRow({ instructor_name: "  ", duration_months: 0 }));
    expect(d!.instructor).toBeNull();
    expect(d!.durationLabel).toBeNull();
  });
});

describe("groupCoursesByTopCategory", () => {
  const categories = [
    cat("board", "Board Exams", null, 1),
    cat("sslc", "SSLC", "board", 1),
    cat("entrance", "Entrance Exams", null, 2),
    cat("neet", "NEET", "entrance", 1),
  ];

  it("groups by the top-level ancestor and puts Other courses last", () => {
    const rawRows = [
      baseRow({ id: "a", name: "A", course_categories: [{ category_id: "sslc", categories: categories[1] }] }),
      baseRow({ id: "b", name: "B", course_categories: [{ category_id: "neet", categories: categories[3] }] }),
      baseRow({ id: "c", name: "C", course_categories: [] }),
    ];
    const rows = rawRows.map(deriveCoursePricing).filter((c) => c !== null);
    const map = buildCourseCategoryMap(rawRows);

    const groups = groupCoursesByTopCategory(rows, map, categories);

    expect(groups.map((g) => g.name)).toEqual(["Board Exams", "Entrance Exams", "Other courses"]);
    expect(groups[0].courses.map((c) => c.id)).toEqual(["a"]);
    expect(groups[2].isOther).toBe(true);
  });

  it("lists a course with several categories once, under the lowest display_order group", () => {
    const rows = [deriveCoursePricing(baseRow({ id: "multi" }))!];
    const map = new Map([["multi", [categories[3], categories[1]]]]); // NEET (entrance, 2), SSLC (board, 1)
    const groups = groupCoursesByTopCategory(rows, map, categories);
    expect(groups).toHaveLength(1);
    expect(groups[0].name).toBe("Board Exams");
    expect(groups[0].courses).toHaveLength(1);
  });

  it("ignores inactive categories (not in the list) and falls back to Other courses", () => {
    const rows = [deriveCoursePricing(baseRow({ id: "x" }))!];
    const map = new Map([["x", [cat("gone", "Gone", null, 1)]]]);
    const groups = groupCoursesByTopCategory(rows, map, categories);
    expect(groups.map((g) => g.name)).toEqual(["Other courses"]);
  });

  it("keeps input order (sequence_order, name) inside a group", () => {
    const rows = [
      deriveCoursePricing(baseRow({ id: "second" }))!,
      deriveCoursePricing(baseRow({ id: "first" }))!,
    ];
    const map = new Map([
      ["second", [categories[0]]],
      ["first", [categories[0]]],
    ]);
    const [group] = groupCoursesByTopCategory(rows, map, categories);
    expect(group.courses.map((c) => c.id)).toEqual(["second", "first"]);
  });
});

describe("isExcludedFromPricing", () => {
  it("excludes the Degree and CBSE 10 courses by exact name", () => {
    expect(isExcludedFromPricing({ name: "Degree", slug: "degree" })).toBe(true);
    expect(isExcludedFromPricing({ name: " degree ", slug: "x" })).toBe(true);
    expect(isExcludedFromPricing({ name: "CBSE 10", slug: "x" })).toBe(true);
    expect(isExcludedFromPricing({ name: "CBSE Class 10", slug: "x" })).toBe(true);
    expect(isExcludedFromPricing({ name: "CBSE Class 10 Complete Course 2026", slug: "x" })).toBe(true);
  });

  it("does not exclude other courses that merely mention these words", () => {
    expect(isExcludedFromPricing({ name: "B.Sc Degree Mathematics", slug: "x" })).toBe(false);
    expect(isExcludedFromPricing({ name: "CBSE Class 12 Physics", slug: "x" })).toBe(false);
  });

  it("drops an excluded course in deriveCoursePricing", () => {
    expect(deriveCoursePricing(baseRow({ name: "Degree" }))).toBeNull();
  });
});

describe("buildBuyHref", () => {
  it("sends logged-in users straight to the enroll (purchase) flow", () => {
    expect(buildBuyHref("physics-12", true)).toBe("/enroll/physics-12");
  });

  it("sends logged-out users to sign-in with a redirect back to the enroll flow", () => {
    expect(buildBuyHref("physics-12", false)).toBe("/auth?redirect=%2Fenroll%2Fphysics-12");
  });

  it("keeps free courses on the public course page for everyone", () => {
    expect(buildBuyHref("intro", false, true)).toBe("/course/intro/");
    expect(buildBuyHref("intro", true, true)).toBe("/course/intro/");
  });
});
