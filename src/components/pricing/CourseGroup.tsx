import { PricingCourseCard } from "@/components/pricing/PricingCourseCard";
import type { CourseGroup as CourseGroupData } from "@/lib/pricingPage";

interface CourseGroupProps {
  group: CourseGroupData;
}

/** H3 for one top-level category, then a grid of its purchasable and free course cards. */
export function CourseGroup({ group }: CourseGroupProps) {
  const headingId = `pricing-group-${group.key}`;
  return (
    <div role="group" aria-labelledby={headingId} className="mb-8 last:mb-0">
      <h3 id={headingId} className="mb-3 text-lg font-semibold md:mb-4">
        {group.name}
      </h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
        {group.courses.map((course) => (
          <PricingCourseCard key={course.id} course={course} />
        ))}
      </div>
    </div>
  );
}
