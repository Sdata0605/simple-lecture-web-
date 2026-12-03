import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { CourseMeta } from "@/components/pricing/PricingCourseCard";
import { PriceBreakdown } from "@/components/pricing/PriceBreakdown";

interface PricingComingSoonCardProps {
  headingLevel?: 3 | 4;
  title: string;
  instructor: string | null;
  durationLabel: string | null;
  total: number;
}

/** Coming-soon course: price shown as an expected price. No link, no button, no tab stop. */
export function PricingComingSoonCard({
  headingLevel = 4,
  title,
  instructor,
  durationLabel,
  total,
}: PricingComingSoonCardProps) {
  const Heading = headingLevel === 3 ? "h3" : "h4";

  return (
    <Card className="flex h-full flex-col border-dashed bg-card/60">
      <CardContent className="flex flex-1 flex-col space-y-3 p-4 md:p-6">
        <div className="flex items-start justify-between gap-2">
          <Heading className="min-w-0 text-lg font-semibold">{title}</Heading>
          <Badge className="shrink-0 bg-warning text-foreground hover:bg-warning">Coming soon</Badge>
        </div>

        <CourseMeta instructor={instructor} durationLabel={durationLabel} />

        <div className="mt-auto space-y-3">
          <PriceBreakdown label="Expected price" total={total} tone="muted" showBreakdown />

          <p className="text-sm text-muted-foreground">Not open for purchase yet</p>
        </div>
      </CardContent>
    </Card>
  );
}
