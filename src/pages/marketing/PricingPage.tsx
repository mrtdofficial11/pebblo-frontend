import { gstRegistered, sellsUsd } from "@/config/sales";
import { Link } from "react-router-dom";
import { Seo, faqJsonLd } from "@/components/Seo";
import { PageHero, Section, SectionHeader } from "@/components/marketing/basics";
import { PricingCard, PricingMatrix } from "@/components/marketing/Pricing";
import { FAQAccordion } from "@/components/marketing/Content";
import { BillingCycleToggle, CurrencyToggle } from "@/components/layout/toggles";
import { Card } from "@/components/ui/primitives";
import { extraAiFix, planPrice, plans } from "@/config/plans";
import { site } from "@/config/site";
import { billingFaq } from "@/content/faq";
import { usePreferences } from "@/hooks/use-preferences";
import { formatCurrency } from "@/lib/currency";

function offerJsonLd(currency: "INR" | "USD", cycle: "monthly" | "annual") {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${site.name} plans`,
    offers: plans.map((p) => ({
      "@type": "Offer",
      name: p.name,
      price: planPrice(p, cycle)[currency],
      priceCurrency: currency,
    })),
  };
}

export default function PricingPage() {
  const { currency, cycle } = usePreferences();
  return (
    <>
      <Seo
        title={sellsUsd ? "Pricing in INR and USD | Pebblo" : "Pricing in INR | Pebblo"}
        description="Start free. Starter, Pro and Agency plans with Launch Check scans, AI fix pull requests and builder credits. Pay with UPI, cards or netbanking."
        jsonLd={[offerJsonLd(currency, cycle), faqJsonLd(billingFaq)]}
      />
      <PageHero eyebrow="Pricing" title="Simple plans. Usage shown before you spend." intro="Start free, upgrade when you are ready for real users.">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <CurrencyToggle />
          <BillingCycleToggle />
        </div>
      </PageHero>

      <Section>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {plans.map((p) => (
            <PricingCard key={p.id} plan={p} />
          ))}
        </div>
        <Card className="mt-6 flex flex-col items-start justify-between gap-2 p-5 sm:flex-row sm:items-center">
          <p className="font-semibold">Need more AI fixes?</p>
          <p className="text-sm text-muted-foreground">
            Extra AI fix pull requests are {formatCurrency(extraAiFix[currency], currency)} each, on any paid plan.
          </p>
        </Card>
      </Section>

      <Section muted>
        <SectionHeader eyebrow="Compare" title="Every plan, side by side" />
        <PricingMatrix />
        <p className="mx-auto mt-8 max-w-3xl text-center text-xs text-muted-foreground">
          {sellsUsd ? "Payments by Razorpay (UPI, cards, netbanking) and Stripe." : "Payments by Razorpay (UPI, cards, netbanking)."}{" "}
          {gstRegistered ? "Prices exclude GST, added at checkout for INR payments." : "No GST is added."} Fair-use limits apply; we show your
          usage before you spend credits.
        </p>
      </Section>

      <Section muted>
        <SectionHeader eyebrow="Billing FAQ" title="Questions about paying" />
        <FAQAccordion items={billingFaq} />
        <p className="mt-8 text-center text-sm">
          Need something custom?{" "}
          <Link to="/contact" className="font-semibold text-primary hover:underline">
            Talk to us
          </Link>
        </p>
      </Section>
    </>
  );
}
