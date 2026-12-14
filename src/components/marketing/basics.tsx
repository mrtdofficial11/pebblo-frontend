import { useEffect, useRef, type ReactNode } from "react";
import { Skeleton } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export function SectionHeader({
  eyebrow,
  title,
  intro,
  align = "center",
  as: Heading = "h2",
}: {
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  align?: "center" | "left";
  as?: "h1" | "h2";
}) {
  return (
    <div className={cn("mb-12 max-w-2xl", align === "center" && "mx-auto text-center")}>
      {eyebrow && <p className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-primary">{eyebrow}</p>}
      <Heading
        className={cn(
          "text-balance font-bold leading-[1.15] tracking-[-0.045em]",
          Heading === "h1" ? "text-4xl sm:text-5xl" : "text-3xl sm:text-4xl",
        )}
      >
        {title}
      </Heading>
      {intro && <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{intro}</p>}
    </div>
  );
}

export function Section({
  id,
  className,
  children,
  muted,
}: {
  id?: string;
  className?: string;
  children: ReactNode;
  muted?: boolean;
}) {
  return (
    <section id={id} className={cn("marketing-section py-16 sm:py-24", muted && "bg-surface", className)}>
      <div className="container">{children}</div>
    </section>
  );
}

/** Fades children in once when they scroll into view. Respects reduced motion via CSS. */
export function ScrollReveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      el.classList.add("is-visible");
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add("is-visible");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={cn("reveal h-full", className)}>
      {children}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="container space-y-6 py-20" aria-busy="true" aria-label="Loading page">
      <Skeleton className="mx-auto h-10 w-2/3 max-w-xl" />
      <Skeleton className="mx-auto h-5 w-1/2 max-w-md" />
      <div className="grid gap-4 pt-8 sm:grid-cols-3">
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
    </div>
  );
}

/** Simple page hero used by inner pages. */
export function PageHero({ eyebrow, title, intro, children }: { eyebrow?: string; title: string; intro?: string; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden border-b bg-surface">
      <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" aria-hidden />
      <div className="container relative py-16 sm:py-20">
        <SectionHeader as="h1" eyebrow={eyebrow} title={title} intro={intro} />
        {children}
      </div>
    </section>
  );
}
