import { ReactNode, Suspense, useEffect, useRef, useState } from "react";

interface DeferUntilVisibleProps {
  children: ReactNode;
  /** Placeholder classes (keep the same height as the real section to avoid layout shift). */
  placeholderClassName?: string;
  /** How far before the viewport the children start loading. */
  rootMargin?: string;
}

/**
 * Renders a same-height placeholder until the spot is near the viewport, then
 * renders the children (usually React.lazy sections) inside Suspense. This keeps
 * below-the-fold chunks off the first load instead of fetching them all at once.
 */
export function DeferUntilVisible({
  children,
  placeholderClassName = "h-64",
  rootMargin = "800px 0px",
}: DeferUntilVisibleProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(
    () => typeof window === "undefined" || typeof IntersectionObserver === "undefined",
  );

  useEffect(() => {
    if (visible) return;
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        // Also load when the spot is already above the viewport (visitor
        // scrolled past it before it mounted), so it never stays a placeholder.
        if (entries.some((e) => e.isIntersecting || e.boundingClientRect.bottom < 0)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible, rootMargin]);

  const placeholder = <div className={placeholderClassName} aria-hidden="true" />;

  if (!visible) return <div ref={ref}>{placeholder}</div>;
  return <Suspense fallback={placeholder}>{children}</Suspense>;
}
