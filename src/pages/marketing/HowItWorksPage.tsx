import { useEffect, useRef, useState } from "react";
import { Seo } from "@/components/Seo";
import { PageHero } from "@/components/marketing/basics";
import { DemoTabs } from "@/components/demo/DemoTabs";
import { SampleReport } from "@/components/marketing/Findings";
import { DiffViewer, rlsFixDiff } from "@/components/marketing/DiffViewer";
import { ImportDemo } from "@/components/demo/demos";
import { Card } from "@/components/ui/primitives";
import { FinalCta } from "@/features/marketing/home/ClosingSections";
import { howSteps } from "@/features/marketing/home/steps";
import { cn } from "@/lib/utils";

function StepVisual({ index }: { index: number }) {
  if (index === 0)
    return (
      <Card className="p-5">
        <ImportDemo running cycle={0} />
      </Card>
    );
  if (index === 1) return <DemoTabs />;
  if (index === 2) return <SampleReport animate={false} />;
  return <DiffViewer lines={rlsFixDiff} fileName="supabase/policies.sql" />;
}

export default function HowItWorksPage() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
        });
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <>
      <Seo
        title="How it works | Pebblo"
        description="Describe or import an app, refine it with a live preview, run Launch Check, then fix and publish. Four steps from idea to live app."
      />
      <PageHero eyebrow="How it works" title="Four steps from idea to live app" />
      <div className="container grid gap-10 py-16 lg:grid-cols-[200px_1fr]">
        <nav aria-label="Steps" className="hidden lg:block">
          <ol className="sticky top-28 space-y-3 border-l pl-4">
            {howSteps.map((s, i) => (
              <li key={s.title}>
                <a
                  href={`#step-${i + 1}`}
                  aria-current={active === i ? "step" : undefined}
                  className={cn(
                    "block text-sm transition-colors",
                    active === i ? "font-semibold text-primary" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {i + 1}. {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="space-y-24">
          {howSteps.map(({ icon: Icon, title, detail }, i) => (
            <section
              key={title}
              id={`step-${i + 1}`}
              data-index={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              className="grid scroll-mt-28 items-center gap-8 md:grid-cols-2"
            >
              <div className={cn(i % 2 === 1 && "md:order-2")}>
                <span className="flex size-11 items-center justify-center rounded-input bg-primary text-primary-foreground">
                  <Icon className="size-5" aria-hidden />
                </span>
                <p className="mt-4 text-sm font-semibold text-primary">Step {i + 1}</p>
                <h2 className="mt-1 text-3xl font-bold">{title}</h2>
                <p className="mt-3 text-muted-foreground">{detail}</p>
              </div>
              <div className={cn("min-w-0", i % 2 === 1 && "md:order-1")}>
                <StepVisual index={i} />
              </div>
            </section>
          ))}
        </div>
      </div>
      <FinalCta />
    </>
  );
}
