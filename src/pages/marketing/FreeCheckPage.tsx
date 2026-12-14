import { Seo } from "@/components/Seo";
import { PageHero, Section, SectionHeader } from "@/components/marketing/basics";
import { CheckGrid } from "@/components/marketing/Content";
import { QuickCheck } from "@/features/marketing/free-check/QuickCheck";
import { FinalCta } from "@/features/marketing/home/ClosingSections";

export default function FreeCheckPage() {
  return (
    <>
      <Seo
        title="Free app check: is your live app safe to launch? | Pebblo"
        description="Paste your app's address for a free outside check: exposed keys, open .env files, security headers and SEO basics. Built with Lovable, Bolt, Replit or v0? This is for you."
      />
      <PageHero
        eyebrow="Free app check"
        title="Is your live app safe to launch?"
        intro="Paste the address of an app you built with Lovable, Bolt, Replit, v0 or anything else. In about 5 seconds we show what anyone on the internet can already see."
      >
        <div className="mt-10">
          <QuickCheck />
        </div>
      </PageHero>
      <Section>
        <SectionHeader eyebrow="Full Launch Check" title="Connect your code to run all 14 checks" intro="The outside check covers what is public. The full check also reads your code and database rules." />
        <CheckGrid />
      </Section>
      <FinalCta />
    </>
  );
}
