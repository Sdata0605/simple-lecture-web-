import { describe, it, expect } from "vitest";
import { LANDING_PAGES } from "./landingPages";

// Copy rules for coming-soon landing pages. These stop the live-class, free-demo,
// medium-of-instruction and 2026 claims from coming back.
const FORBIDDEN_FOR_COMING_SOON: { name: string; re: RegExp }[] = [
  { name: "live class claim", re: /\blive\b/i },
  { name: "free demo claim", re: /\bdemo\b/i },
  { name: "2026 date", re: /2026/ },
  { name: "medium-of-instruction claim", re: /hindi|english medium|medium/i },
  { name: "24x7 claim", re: /24\s*[x×]\s*7/i },
];

function copyFields(p: (typeof LANDING_PAGES)[number]): string[] {
  return [
    p.h1,
    p.title,
    p.description,
    p.keywords,
    p.heroSubtitle,
    p.intro,
    ...p.features.flatMap((f) => [f.title, f.body]),
    ...p.whyUs,
    ...p.faqs.flatMap((f) => [f.q, f.a]),
    p.ctaText ?? "",
  ];
}

describe("landing page copy", () => {
  it("has unique slugs", () => {
    const slugs = LANDING_PAGES.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("keeps SEO title and description within length limits", () => {
    for (const p of LANDING_PAGES) {
      expect(p.title.length, p.slug).toBeLessThan(70);
      expect(p.description.length, p.slug).toBeLessThan(160);
    }
  });

  for (const p of LANDING_PAGES.filter((x) => x.comingSoon)) {
    describe(`coming-soon page /learn/${p.slug}`, () => {
      it("is marked coming soon in its heading and title", () => {
        expect(p.h1).toMatch(/coming soon/i);
        expect(p.title).toMatch(/coming soon/i);
      });

      it("has no live-class, demo, 2026 or medium claims", () => {
        for (const field of copyFields(p)) {
          for (const { name, re } of FORBIDDEN_FOR_COMING_SOON) {
            expect(field, `${name} in "${field}"`).not.toMatch(re);
          }
        }
      });

      it("points Notify me at its course page, or at the course list", () => {
        expect(p.notifyCourseSlug ?? "/programs/").toMatch(/^[a-z0-9-]+$|^\/programs\/$/);
      });

      it("does not point at a purchase course", () => {
        expect(p.ctaCourseSlug).toBeUndefined();
      });
    });
  }

  it("keeps internal related links pointing at real pages", () => {
    const slugs = new Set(LANDING_PAGES.map((p) => p.slug));
    const staticOk = new Set(["/pricing/", "/programs/", "/contact/"]);
    for (const p of LANDING_PAGES) {
      for (const link of p.relatedLinks ?? []) {
        if (link.href.startsWith("/learn/")) {
          const slug = link.href.replace(/^\/learn\//, "").replace(/\/$/, "");
          expect(slugs.has(slug), `${p.slug} -> ${link.href}`).toBe(true);
        } else {
          expect(staticOk.has(link.href), `${p.slug} -> ${link.href}`).toBe(true);
        }
      }
    }
  });
});
