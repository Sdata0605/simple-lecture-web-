import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Six course-card skeletons (three on mobile). Announces loading to screen readers. */
export function PricingCoursesSkeleton() {
  return (
    <div>
      <span className="sr-only" role="status">
        Loading prices…
      </span>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3" aria-hidden="true">
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i} className={i >= 3 ? "hidden md:block" : undefined}>
            <CardContent className="space-y-3 p-4 md:p-6">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-8 w-1/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-11 w-full md:h-10" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
