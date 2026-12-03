import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { GST_RATE, splitInclusiveGST } from "@/lib/gst";
import { formatPriceINR } from "@/lib/pricing";
import type { PricingCourse } from "@/lib/pricingPage";

interface CoursePriceTableProps {
  courses: PricingCourse[];
}

const GST_PERCENT = Math.round(GST_RATE * 100);

/** Desktop-only "Compare all courses" table. Closed by default. Not rendered below md. */
export function CoursePriceTable({ courses }: CoursePriceTableProps) {
  if (courses.length === 0) return null;

  return (
    <Collapsible className="mt-8 hidden md:block">
      <CollapsibleTrigger asChild>
        <Button variant="outline" className="group">
          Compare all courses
          <ChevronDown className="ml-2 h-4 w-4 transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-4 overflow-x-auto rounded-lg border bg-card">
        <Table>
          <TableCaption>All course prices, including {GST_PERCENT}% GST</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Course</TableHead>
              <TableHead scope="col">Duration</TableHead>
              <TableHead scope="col" className="text-right">Base price</TableHead>
              <TableHead scope="col" className="text-right">GST ({GST_PERCENT}%)</TableHead>
              <TableHead scope="col" className="text-right">Total (incl. GST)</TableHead>
              <TableHead scope="col">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {courses.map((course) => {
              const isFree = course.status === "free";
              const { base, gst } = splitInclusiveGST(course.total);
              return (
                <TableRow key={course.id}>
                  <th scope="row" className="px-4 py-3 text-left font-medium">
                    {course.name}
                  </th>
                  <TableCell>{course.durationLabel ?? "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{isFree ? "—" : formatPriceINR(base)}</TableCell>
                  <TableCell className="text-right tabular-nums">{isFree ? "—" : formatPriceINR(gst)}</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {isFree ? "Free" : formatPriceINR(course.total)}
                  </TableCell>
                  <TableCell>
                    {course.status === "coming_soon" ? (
                      <Badge className="bg-warning text-foreground hover:bg-warning">Coming soon</Badge>
                    ) : (
                      <Link
                        to={`/course/${course.slug}/`}
                        className="font-medium text-primary underline-offset-4 hover:underline"
                        aria-label={`View ${course.name}`}
                      >
                        View
                      </Link>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CollapsibleContent>
    </Collapsible>
  );
}
