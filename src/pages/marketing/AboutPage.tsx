import { Eye, HandHeart, Scale, ShieldCheck } from "lucide-react";
import { Seo } from "@/components/Seo";
import { Card } from "@/components/ui/primitives";
import { PageHero, Section, SectionHeader } from "@/components/marketing/basics";
import { FinalCta } from "@/features/marketing/home/ClosingSections";

const values = [
  { icon: Eye, title: "Show the cost first", body: "Credits, limits and prices are visible before you spend, never after." },
  { icon: ShieldCheck, title: "Safe by default", body: "Fixes arrive as pull requests. We never change a live app on our own." },
  { icon: Scale, title: "Honest claims", body: "Automated checks reduce risk; we say clearly what they do not cover." },
  { icon: HandHeart, title: "Plain answers", body: "Every problem comes with what is wrong, why it matters and how to fix it." },
];

export default function AboutPage() {
  return (
    <>
      <Seo
        title="About | Pebblo"
        description="Why we built Pebblo: AI makes building apps easy, but launching them safely is still hard. Built in India for makers everywhere."
      />
      <PageHero
        eyebrow="About"
        title="We help makers get from preview to production"
        intro="Our mission: anyone who can describe an app should be able to launch it safely to real customers."
      />
      <Section>
        <div className="mx-auto max-w-3xl space-y-5 text-lg leading-relaxed">
          <h2 className="text-3xl font-bold">Why we built it</h2>
          <p>
            AI builders made it possible to go from an idea to a working preview in an afternoon. Then the hard part
            starts: logins that are not really protected, database tables anyone can read, payment webhooks nobody
            checks, and bug loops that eat credits.
          </p>
          <p>
            We kept seeing the same handful of problems in apps from every tool. So we built one place to build new
            apps, bring in existing ones, find what will break, and fix it without risking the live app.
          </p>
          <p>
            We are built in India for makers everywhere, so pricing works in rupees with UPI as well as in dollars.
          </p>
        </div>
      </Section>
      <Section muted>
        <SectionHeader eyebrow="Values" title="How we work" />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {values.map(({ icon: Icon, title, body }) => (
            <li key={title}>
              <Card className="h-full p-5">
                <Icon className="size-5 text-primary" aria-hidden />
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{body}</p>
              </Card>
            </li>
          ))}
        </ul>
      </Section>
      <FinalCta />
    </>
  );
}
