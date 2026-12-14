import { Link } from "react-router-dom";
import { Info } from "lucide-react";
import { Seo } from "@/components/Seo";
import { Card } from "@/components/ui/primitives";
import { Section, SectionHeader } from "@/components/marketing/basics";
import { SampleReport } from "@/components/marketing/Findings";
import { CheckGrid } from "@/components/marketing/Content";
import { SeverityPill } from "@/components/marketing/SeverityPill";
import { scoreWeights, severityInfo } from "@/content/checks";
import { FinalCta } from "@/features/marketing/home/ClosingSections";
import { CtaButtons } from "@/features/marketing/home/HeroSection";
import { t } from "@/i18n";
import type { Severity } from "@/types";

export default function LaunchCheckPage() {
  return (
    <>
      <Seo
        title="Launch Check: security and readiness scan | Pebblo"
        description="Scan your app for exposed keys, open database tables, unverified payment webhooks and 11 more problems. Plain-English results and fixes."
      />
      <section className="border-b bg-surface">
        <div className="container grid items-center gap-10 py-16 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-primary">Launch Check</p>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Know your app is safe to launch</h1>
            <p className="mt-4 text-lg text-muted-foreground">
              One scan checks secrets, database rules, login, payments, headers, packages, deploys and store readiness,
              then tells you what to fix first.
            </p>
            <div className="mt-8">
              <CtaButtons source="launch_check_hero" />
              <p className="mt-4 text-sm text-muted-foreground">
                Already live? <Link to="/free-check" className="font-medium text-primary hover:underline">Check your app's address for free</Link>, no sign-up.
              </p>
            </div>
          </div>
          <SampleReport />
        </div>
      </section>

      <Section>
        <SectionHeader eyebrow="14 checks" title="What we check, and why it matters" />
        <CheckGrid withWhy />
      </Section>

      <Section muted>
        <SectionHeader eyebrow="Severity" title="Four levels, each with a clear next step" />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(Object.keys(severityInfo) as Severity[]).map((s) => (
            <li key={s}>
              <Card className="h-full p-5">
                <SeverityPill severity={s} />
                <p className="mt-3 text-sm text-muted-foreground">{severityInfo[s].meaning}</p>
              </Card>
            </li>
          ))}
        </ul>
      </Section>

      <Section>
        <SectionHeader
          eyebrow="How scoring works"
          title="A score out of 100"
          intro="Each category is weighted by how much harm a problem there can do. Open critical findings cap your score below 85, so an app with a critical issue can never show as launch-ready."
        />
        <Card className="mx-auto max-w-2xl p-6">
          <ul className="space-y-4">
            {scoreWeights.map((w) => (
              <li key={w.label}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{w.label}</span>
                  <span className="font-semibold tabular-nums">{w.weight}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-pill bg-muted" aria-hidden>
                  <div className="h-full rounded-pill bg-primary" style={{ width: `${w.weight * 3}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <p className="mx-auto mt-8 flex max-w-2xl gap-2 rounded-input border bg-surface p-4 text-sm">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          {t.launchCheckNote}
        </p>
      </Section>
      <FinalCta />
    </>
  );
}
