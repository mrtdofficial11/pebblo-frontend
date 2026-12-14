import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/primitives";
import { Section, SectionHeader } from "@/components/marketing/basics";
import { PricingCard } from "@/components/marketing/Pricing";
import { WaitlistForm } from "@/components/marketing/WaitlistForm";
import { ComparisonTable, FAQAccordion, Testimonials } from "@/components/marketing/Content";
import { BillingCycleToggle, CurrencyToggle } from "@/components/layout/toggles";
import { plans, teaserPlanIds } from "@/config/plans";
import { coreFaq } from "@/content/faq";
import { t } from "@/i18n";
import { PromptBox } from "./PromptBox";

export function WhySection() {
  return (
    <Section muted>
      <SectionHeader eyebrow="Why Pebblo" title="Built for getting apps live, not just started" />
      <ComparisonTable />
    </Section>
  );
}

export function PricingTeaser() {
  return (
    <Section>
      <SectionHeader eyebrow="Pricing" title="Start free. Pay in INR or USD." />
      <div className="mb-8 flex flex-wrap items-center justify-center gap-3">
        <CurrencyToggle />
        <BillingCycleToggle />
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        {plans
          .filter((p) => teaserPlanIds.includes(p.id))
          .map((p) => (
            <PricingCard key={p.id} plan={p} />
          ))}
      </div>
      <p className="mt-8 text-center">
        <Link to="/pricing" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
          {t.cta.seePricing} <ArrowRight className="size-4" aria-hidden />
        </Link>
      </p>
    </Section>
  );
}

export function EarlyAccessSection() {
  return (
    <Section>
      <Testimonials />
      <Card className="mx-auto max-w-2xl p-8 text-center sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">A note from the founders</p>
        <p className="mt-4 text-2xl font-semibold leading-snug">
          “We are onboarding our first 100 customers and reading every message.”
        </p>
        <p className="mt-3 text-muted-foreground">
          Join the waitlist and tell us what you are building. We will reach out personally.
        </p>
        <WaitlistForm source="early_access" className="mx-auto mt-6 max-w-md text-left" />
      </Card>
    </Section>
  );
}

export function HomeFaq() {
  return (
    <Section muted>
      <SectionHeader eyebrow="FAQ" title="Questions, answered honestly" />
      <FAQAccordion items={coreFaq} />
    </Section>
  );
}

export function FinalCta() {
  return (
    <section className="aurora relative overflow-hidden border-t">
      <div className="aurora-glow" aria-hidden />
      <div className="container relative flex flex-col items-center py-20 text-center sm:py-28">
        <h2 className="max-w-2xl text-balance text-3xl font-bold tracking-[-0.045em] sm:text-5xl">
          Your app is closer to launch than you think.
        </h2>
        <p className="mt-4 max-w-lg text-muted-foreground">Describe it, or paste the link to the one you already built.</p>
        <PromptBox source="final_cta" className="mt-8 max-w-2xl" />
      </div>
    </section>
  );
}
