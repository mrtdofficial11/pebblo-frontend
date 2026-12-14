import { Seo, faqJsonLd } from "@/components/Seo";
import { coreFaq } from "@/content/faq";
import { DemoSection, HeroSection } from "@/features/marketing/home/HeroSection";
import { IdeasShowcase } from "@/features/marketing/home/IdeasShowcase";
import { PillarsSection, ProblemsStrip } from "@/features/marketing/home/ProblemsAndPillars";
import {
  FixShowcase,
  HowItWorksStrip,
  LaunchCheckShowcase,
  WhatWeCheck,
} from "@/features/marketing/home/ShowcaseSections";
import {
  EarlyAccessSection,
  FinalCta,
  HomeFaq,
  PricingTeaser,
  WhySection,
} from "@/features/marketing/home/ClosingSections";

/**
 * Order: one clear action first (hero prompt box), then ideas to start from,
 * then the proof (demo, problems, how it works, Launch Check), then pricing and FAQ.
 */
export default function HomePage() {
  return (
    <>
      <Seo
        title="Pebblo: Build, fix and launch apps with AI"
        description="Describe an app and watch it appear, or import one from Lovable, Bolt, Replit or GitHub. Launch Check finds security and payment problems, then fixes them."
        jsonLd={faqJsonLd(coreFaq)}
      />
      <HeroSection />
      <IdeasShowcase />
      <DemoSection />
      <ProblemsStrip />
      <PillarsSection />
      <HowItWorksStrip />
      <LaunchCheckShowcase />
      <FixShowcase />
      <WhatWeCheck />
      <WhySection />
      <PricingTeaser />
      <EarlyAccessSection />
      <HomeFaq />
      <FinalCta />
    </>
  );
}
