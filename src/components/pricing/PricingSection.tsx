import type { ReactNode } from "react";

interface PricingSectionProps {
  id: string;
  title: string;
  /** Right-aligned header content, e.g. a count or a "Coming soon" badge. */
  aside?: ReactNode;
  /** Text under the H2, e.g. a GST caption. */
  caption?: ReactNode;
  busy?: boolean;
  children: ReactNode;
}

/** Section wrapper: <section id aria-labelledby> + H2 + optional aside and caption. */
export function PricingSection({ id, title, aside, caption, busy = false, children }: PricingSectionProps) {
  const headingId = `${id}-heading`;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      aria-busy={busy || undefined}
      className="scroll-mt-20 border-t py-8 md:py-12"
    >
      <div className="container mx-auto px-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 md:mb-6">
          <h2 id={headingId} className="text-xl font-semibold md:text-2xl">
            {title}
          </h2>
          {aside}
        </div>
        {caption && <div className="mb-4 text-sm text-muted-foreground">{caption}</div>}
        {children}
      </div>
    </section>
  );
}
