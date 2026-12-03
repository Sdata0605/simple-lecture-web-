import { useMemo } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Home, ChevronRight as ChevronRightIcon } from "lucide-react";
import { SEOHead } from "@/components/SEO";
import { SmartHeader } from "@/components/SmartHeader";
import { Footer } from "@/components/Footer";
import { BottomNav } from "@/components/mobile/BottomNav";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CourseGroup } from "@/components/pricing/CourseGroup";
import { CoursePriceTable } from "@/components/pricing/CoursePriceTable";
import { PricingComingSoonCard } from "@/components/pricing/PricingComingSoonCard";
import { PricingCoursesSkeleton } from "@/components/pricing/PricingSkeleton";
import { PricingFaq } from "@/components/pricing/PricingFaq";
import { PricingHero } from "@/components/pricing/PricingHero";
import { PricingSection } from "@/components/pricing/PricingSection";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePricingCourses } from "@/hooks/usePricingCourses";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/constants";
import { generateBreadcrumbSchema, generateCollectionPageSchema } from "@/lib/seo/structuredData";
import {
  deriveCoursePricing,
  groupCoursesByTopCategory,
  type PricingCourse,
} from "@/lib/pricingPage";
import { cn } from "@/lib/utils";

const PAGE_TITLE = "Pricing: Course Fees incl. GST";
const PAGE_DESCRIPTION =
  "See SimpleLecture course fees with the base price and 18% GST shown for every course, including courses coming soon.";
const CANONICAL_URL = "https://simplelecture.com/pricing";
const SITE_URL = "https://simplelecture.com";

const Pricing = () => {
  const isMobile = useIsMobile();
  const {
    courseRows,
    categories,
    courseCategories,
    isLoading,
    isError,
    refetch,
  } = usePricingCourses();

  const courses = useMemo(
    () =>
      courseRows
        .map(deriveCoursePricing)
        .filter((c): c is PricingCourse => c !== null),
    [courseRows],
  );

  const purchasable = useMemo(() => courses.filter((c) => c.status !== "coming_soon"), [courses]);
  const comingSoon = useMemo(() => courses.filter((c) => c.status === "coming_soon"), [courses]);

  const groups = useMemo(
    () => groupCoursesByTopCategory(purchasable, courseCategories, categories),
    [purchasable, courseCategories, categories],
  );

  const purchasableCount = purchasable.length;
  const comingSoonCount = comingSoon.length;

  const structuredData = useMemo(() => {
    const breadcrumb = generateBreadcrumbSchema([
      { name: "Home", url: `${SITE_URL}/` },
      { name: "Pricing", url: CANONICAL_URL },
    ]);
    if (purchasable.length === 0) return breadcrumb;
    const collection = generateCollectionPageSchema(
      "Course pricing",
      CANONICAL_URL,
      PAGE_DESCRIPTION,
      purchasable.map((c) => ({ name: c.name, url: `${SITE_URL}/course/${c.slug}` })),
    );
    return { "@context": "https://schema.org", "@graph": [breadcrumb, collection] };
  }, [purchasable]);

  const renderCourses = () => {
    if (isLoading) return <PricingCoursesSkeleton />;

    if (isError) {
      return (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Couldn't load prices</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>Please check your connection and try again.</p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      );
    }

    if (courses.length === 0) {
      return (
        <Card className="p-8 text-center">
          <h3 className="mb-2 text-lg font-semibold">No courses available right now</h3>
          <p className="mb-4 text-sm text-muted-foreground">
            New courses are added regularly. Check back soon.
          </p>
          <Button variant="outline" asChild>
            <Link to="/programs/">Browse programs</Link>
          </Button>
        </Card>
      );
    }

    return (
      <>
        {purchasableCount === 0 && comingSoonCount > 0 && (
          <Alert className="mb-6">
            <AlertTitle>No courses are open for purchase right now</AlertTitle>
            <AlertDescription>The courses below are coming soon.</AlertDescription>
          </Alert>
        )}
        <div className="space-y-10">
          {groups.map((group) => (
            <CourseGroup key={group.key} group={group} />
          ))}
        </div>

        {comingSoon.length > 0 && (
          <div id="coming-soon" className="mt-10 scroll-mt-20">
            <h3 id="coming-soon-heading" className="mb-3 text-lg font-semibold md:mb-4">
              Coming soon
            </h3>
            <div
              role="group"
              aria-labelledby="coming-soon-heading"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3"
            >
              {comingSoon.map((course) => (
                <PricingComingSoonCard
                  key={course.id}
                  title={course.name}
                  instructor={course.instructor}
                  durationLabel={course.durationLabel}
                  total={course.total}
                />
              ))}
            </div>
          </div>
        )}

        <CoursePriceTable courses={[...groups.flatMap((g) => g.courses), ...comingSoon]} />
      </>
    );
  };

  return (
    <>
      <SEOHead
        title={PAGE_TITLE}
        description={PAGE_DESCRIPTION}
        canonicalUrl={CANONICAL_URL}
        ogImage={DEFAULT_OG_IMAGE}
        structuredData={structuredData}
      />
      <SmartHeader />

      <main className={cn("min-h-screen bg-background", isMobile && "pb-24")}>
        {/* Breadcrumb: desktop only, as on Programs */}
        <nav aria-label="Breadcrumb" className="hidden border-b bg-muted/30 md:block">
          <div className="container mx-auto px-4 py-3">
            <ol className="flex items-center gap-2 text-sm text-muted-foreground">
              <li>
                <Link to="/" className="flex items-center gap-1 transition-colors hover:text-primary">
                  <Home className="h-4 w-4" aria-hidden="true" />
                  Home
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRightIcon className="h-4 w-4" />
              </li>
              <li>
                <span aria-current="page" className="font-medium text-foreground">
                  Pricing
                </span>
              </li>
            </ol>
          </div>
        </nav>

        <PricingHero />

        <PricingSection
          id="courses"
          title="Courses"
          busy={isLoading}
          aside={
            !isLoading && !isError && courses.length > 0 ? (
              <p className="text-sm text-muted-foreground">
                {purchasableCount} available · {comingSoonCount} coming soon
              </p>
            ) : undefined
          }
        >
          {renderCourses()}
        </PricingSection>

        <PricingSection id="how-pricing-works" title="How pricing works">
          <PricingFaq />
        </PricingSection>
      </main>

      <Footer />
      {isMobile && <BottomNav />}
    </>
  );
};

export default Pricing;
