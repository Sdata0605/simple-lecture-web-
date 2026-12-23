import { Link } from "react-router-dom";
import { ArrowRight, Check, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useFreeAccessCourse } from "@/hooks/useFreeAccess";
import { freeAccessHref } from "@/lib/freeAccess";
import type { OfferContent } from "@/lib/offers";

const HIGHLIGHTS = ["All chapters unlocked", "AI Teacher for your doubts", "Tests and practice questions"];

/** Shown only while the Class 10 SSLC course is free. */
export function FreeAccessBanner({ className = "" }: { className?: string }) {
  const { data: freeCourse } = useFreeAccessCourse();
  const { user } = useAuth();
  if (!freeCourse) return null;
  const worth = freeCourse.original_price_inr ?? 0;
  // Text is edited in Admin → Course → Offers.
  const text = (freeCourse.offer_content ?? {}) as OfferContent;

  return (
    <div className={`container mx-auto px-4 ${className}`}>
      <section
        aria-label="Class 10 SSLC course is free"
        className="flex flex-col gap-5 rounded-2xl border-2 border-warning bg-primary p-5 text-primary-foreground shadow-lg lg:flex-row lg:items-center lg:justify-between lg:p-8"
      >
        <div className="space-y-3">
          <span className="offer-gold inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold uppercase">
            <Gift className="h-3.5 w-3.5" /> {text.label || "SSLC exam gift"}
          </span>
          <h2 className="text-2xl font-black leading-tight md:text-4xl">
            {text.banner_title || "Full Class 10 SSLC Course at ₹0"}
          </h2>
          <p className="text-sm opacity-90 md:text-base">
            {text.banner_subtitle || "Karnataka board students, start preparing today. No payment, no card."}
          </p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
            {HIGHLIGHTS.map((text) => (
              <li key={text} className="flex items-center gap-1.5">
                <Check className="h-4 w-4" /> {text}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-4">
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black md:text-5xl">₹0</span>
            {worth > 0 && (
              <span className="text-lg line-through opacity-70">₹{worth.toLocaleString("en-IN")}</span>
            )}
          </div>
          <Button asChild size="lg" variant="secondary" className="font-bold">
            <Link to={freeAccessHref(!!user)}>
              {text.banner_cta || (user ? "Start learning free" : "Get free access")} <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
