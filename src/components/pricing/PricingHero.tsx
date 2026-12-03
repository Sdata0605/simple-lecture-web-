import { Info } from "lucide-react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { GST_RATE } from "@/lib/gst";

const GST_PERCENT = Math.round(GST_RATE * 100);

const JUMP_LINKS = [
  { href: "#courses", label: "Courses" },
  { href: "#coming-soon", label: "Coming soon" },
  { href: "#how-pricing-works", label: "How pricing works" },
];

/** H1, subtitle, GST note and in-page jump links. */
export function PricingHero() {
  return (
    <div className="border-b bg-gradient-to-br from-primary/10 via-primary/5 to-background">
      <div className="container mx-auto px-4 py-8 md:py-12">
        <h1 className="mb-2 text-2xl font-bold md:text-4xl">Pricing</h1>
        <p className="text-sm text-muted-foreground md:text-base">
          Transparent prices for every SimpleLecture course and plan.
        </p>
        <p className="mt-3 flex items-start gap-2 text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            All course prices include {GST_PERCENT}% GST. The base price and GST are shown for each course.
          </span>
        </p>

        <nav aria-label="Jump to a section" className="mt-6">
          <ScrollArea className="w-full whitespace-nowrap">
            <ul className="flex gap-2 pb-3">
              {JUMP_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="inline-flex min-h-11 items-center rounded-full border bg-card px-4 text-sm font-medium shadow-sm hover:text-primary md:min-h-9"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </nav>
      </div>
    </div>
  );
}
