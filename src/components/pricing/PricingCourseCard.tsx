import { Link } from "react-router-dom";
import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { OfferBadge } from "@/components/offers/OfferComponents";
import { PriceBreakdown } from "@/components/pricing/PriceBreakdown";
import { useAuth } from "@/contexts/AuthContext";
import { buildBuyHref, type PricingCourse } from "@/lib/pricingPage";

interface CourseMetaProps {
  instructor: string | null;
  durationLabel: string | null;
}

/** "by Instructor · Clock 12 months". Omitted entirely when both parts are missing. */
export function CourseMeta({ instructor, durationLabel }: CourseMetaProps) {
  if (!instructor && !durationLabel) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-1 text-sm text-muted-foreground">
      {instructor && <span>by {instructor}</span>}
      {instructor && durationLabel && <span aria-hidden="true">·</span>}
      {durationLabel && (
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {durationLabel}
        </span>
      )}
    </p>
  );
}

interface PricingCourseCardProps {
  course: PricingCourse;
  /** H3 when the card is not inside a group, H4 inside a category group. */
  headingLevel?: 3 | 4;
}

/** Purchasable or free course. Only the button navigates; the card itself is not a link. */
export function PricingCourseCard({ course, headingLevel = 4 }: PricingCourseCardProps) {
  const Heading = headingLevel === 3 ? "h3" : "h4";
  const isFree = course.status === "free";
  const { isAuthenticated } = useAuth();
  const href = buildBuyHref(course.slug, isAuthenticated, isFree);

  return (
    <Card className="flex h-full flex-col shadow-sm transition-shadow hover:shadow-lg">
      <CardContent className="flex flex-1 flex-col space-y-3 p-4 md:p-6">
        {(course.offer_active || course.discountPct !== null) && (
          <div className="flex flex-wrap gap-2">
            <OfferBadge course={course} />
            {course.discountPct !== null && course.discountPct > 0 && (
              <Badge variant="secondary" className="text-success">
                {course.discountPct}% off
              </Badge>
            )}
          </div>
        )}

        <Heading className="line-clamp-2 text-base font-semibold md:text-lg">{course.name}</Heading>

        <CourseMeta instructor={course.instructor} durationLabel={course.durationLabel} />

        <div className="mt-auto space-y-3">
          {isFree ? (
            <p className="text-2xl font-bold text-success">
              <span className="sr-only">Current price </span>
              Free
            </p>
          ) : (
            <PriceBreakdown total={course.total} strike={course.strike} />
          )}

          <Button asChild size="lg" className="h-11 w-full md:h-10 md:text-sm">
            <Link to={href} aria-label={`${isFree ? "View" : "Buy"} ${course.name}`}>
              {isFree ? "View course" : "Buy"}
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
