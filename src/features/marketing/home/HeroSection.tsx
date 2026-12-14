import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DemoTabs } from "@/components/demo/DemoTabs";
import { appUrl } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";
import { t } from "@/i18n";
import { PromptBox } from "./PromptBox";

/** Two-button CTA, used on inner pages and dark sections. */
export function CtaButtons({ source, inverse = false }: { source: string; inverse?: boolean }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Button size="lg" variant={inverse ? "inverse" : "default"} asChild>
        <a href={appUrl("/signup")} onClick={() => trackEvent("cta_click", { cta: "start_building", source })}>
          {t.cta.startBuilding}
        </a>
      </Button>
      <Button size="lg" variant={inverse ? "outlineInverse" : "secondary"} asChild>
        <a href={appUrl("/import")} onClick={() => trackEvent("cta_click", { cta: "check_existing", source })}>
          {t.cta.checkExisting}
        </a>
      </Button>
    </div>
  );
}

/** Centered hero: one headline, one line, and a prompt box as the main action. */
export function HeroSection() {
  return (
    <section className="aurora relative overflow-hidden">
      <div className="aurora-glow" aria-hidden />
      <div className="container relative flex flex-col items-center pb-24 pt-14 text-center sm:pb-32 sm:pt-20">
        <p className="hero-eyebrow">
          <Sparkles className="size-3.5" aria-hidden /> Build new apps, or fix the one you already made
        </p>
        <h1 className="mt-6 max-w-4xl text-balance text-5xl font-extrabold leading-[1.02] tracking-[-0.055em] sm:text-7xl">
          Build it. Fix it. <span className="text-brand-gradient">Launch it.</span>
        </h1>
        <p className="mt-5 max-w-xl text-pretty text-lg text-muted-foreground sm:text-xl">
          Describe your idea and watch it become a real app. Then make it safe and ready for real customers.
        </p>
        <PromptBox source="hero" className="mt-10 max-w-2xl" />
      </div>
    </section>
  );
}

/** The live sample demo (Build, Import, Launch Check) just below the hero. */
export function DemoSection() {
  return (
    <section className="marketing-section py-16 sm:py-24">
      <div className="container grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-primary">See it work</p>
          <h2 className="text-balance text-3xl font-bold leading-[1.15] tracking-[-0.045em] sm:text-4xl">From a sentence to a working app, then a safe launch</h2>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
            Type what you want and watch the preview appear. Bring an app from Lovable, Bolt, Replit or GitHub. Then run a Launch Check to find what would break with real users.
          </p>
          <div className="mt-8">
            <CtaButtons source="demo_section" />
          </div>
        </div>
        <div className="min-w-0">
          <DemoTabs />
        </div>
      </div>
    </section>
  );
}
