import { Separator } from "@/components/ui/separator";
import { GST_RATE, splitInclusiveGST } from "@/lib/gst";
import { formatPriceINR } from "@/lib/pricing";
import { cn } from "@/lib/utils";

interface PriceBreakdownProps {
  /** GST-inclusive total, as stored in courses.price_inr */
  total: number;
  /** Original GST-inclusive price, shown struck through. Not split. */
  strike?: number | null;
  tone?: "default" | "muted";
  /** When false, only the total is shown, with `caption` underneath. */
  showBreakdown?: boolean;
  /** Caption used when the breakdown is hidden. */
  caption?: string;
  /** Optional label above the total, e.g. "Expected price". */
  label?: string;
}

const GST_PERCENT = Math.round(GST_RATE * 100);

export function PriceBreakdown({
  total,
  strike = null,
  tone = "default",
  showBreakdown = true,
  caption,
  label,
}: PriceBreakdownProps) {
  const { base, gst } = splitInclusiveGST(total);

  return (
    <div className="space-y-1">
      {label && <p className="text-sm text-muted-foreground">{label}</p>}
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="sr-only">Current price </span>
        <span
          className={cn(
            "text-2xl font-bold tabular-nums",
            tone === "muted" ? "text-muted-foreground" : "text-primary",
          )}
        >
          {formatPriceINR(total)}
        </span>
        {strike !== null && strike > total && (
          <s className="text-sm text-muted-foreground tabular-nums">
            <span className="sr-only">Original price </span>
            {formatPriceINR(strike)}
          </s>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {showBreakdown ? `incl. ${GST_PERCENT}% GST` : caption}
      </p>
      {showBreakdown && (
        <>
          <Separator className="my-2" />
          <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm tabular-nums">
            <dt className="text-muted-foreground">Base price</dt>
            <dd className="text-right">{formatPriceINR(base)}</dd>
            <dt className="text-muted-foreground">GST ({GST_PERCENT}%)</dt>
            <dd className="text-right">{formatPriceINR(gst)}</dd>
            <dt className="font-semibold">Total</dt>
            <dd className="text-right font-semibold">{formatPriceINR(total)}</dd>
          </dl>
        </>
      )}
    </div>
  );
}
