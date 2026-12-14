import { Link } from "react-router-dom";
import { GitPullRequest } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { ScrollReveal, Section, SectionHeader } from "@/components/marketing/basics";
import { SampleReport } from "@/components/marketing/Findings";
import { DiffViewer, rlsFixDiff } from "@/components/marketing/DiffViewer";
import { CheckGrid } from "@/components/marketing/Content";
import { trackEvent } from "@/lib/analytics";
import { t } from "@/i18n";
import { howSteps } from "./steps";

export function HowItWorksStrip() {
  return (
    <Section muted>
      <SectionHeader eyebrow="How it works" title="From idea to live app in four steps" />
      <ol className="relative grid gap-8 md:grid-cols-4">
        <div className="absolute left-0 right-0 top-6 hidden h-px bg-border md:block" aria-hidden />
        {howSteps.map(({ icon: Icon, title, body }, i) => (
          <li key={title} className="relative">
            <span className="relative z-10 flex size-12 items-center justify-center rounded-full border-4 border-surface bg-primary text-primary-foreground">
              <Icon className="size-5" aria-hidden />
            </span>
            <p className="mt-4 text-xs font-semibold text-primary">Step {i + 1}</p>
            <h3 className="mt-1 font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{body}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function LaunchCheckShowcase() {
  return (
    <Section>
      <div className="grid items-start gap-10 lg:grid-cols-2">
        <div className="lg:sticky lg:top-24">
          <SectionHeader
            align="left"
            eyebrow="Launch Check"
            title="See what will break before your customers do"
            intro="One scan reads your code, database rules and payment setup, then explains each problem in plain English with a fix you can apply."
          />
          <ul className="space-y-3 text-sm">
            <li>
              <strong>Severity you can act on.</strong> Critical means fix before launch; low means polish.
            </li>
            <li>
              <strong>Fix with AI.</strong> Every finding comes with a fix you can review first.
            </li>
            <li>
              <strong>Honest limits.</strong> {t.launchCheckNote}
            </li>
          </ul>
          <Button variant="secondary" className="mt-6" asChild>
            <Link to="/launch-check">How Launch Check works</Link>
          </Button>
        </div>
        <ScrollReveal>
          <SampleReport />
        </ScrollReveal>
      </div>
    </Section>
  );
}

export function FixShowcase() {
  return (
    <Section muted>
      <SectionHeader
        eyebrow="Fix with AI"
        title="A real fix, not a guess"
        intro="Here the database table was open to anyone. The fix turns on row-level security and adds policies so customers only see their own orders."
      />
      <ScrollReveal className="mx-auto max-w-3xl">
        <DiffViewer lines={rlsFixDiff} fileName="supabase/policies.sql" />
        <div className="mt-5 flex flex-col items-center gap-3 text-center">
          <Button
            onClick={() => {
              trackEvent("sample_fix_pr", { source: "fix_showcase" });
              toast.success("Sample pull request opened", {
                description: "#42 · Enable row-level security on orders",
              });
            }}
          >
            <GitPullRequest aria-hidden /> Open pull request
          </Button>
          <p className="text-sm text-muted-foreground">
            Fixes arrive as pull requests you can review. We never change your live app directly.
          </p>
        </div>
      </ScrollReveal>
    </Section>
  );
}

export function WhatWeCheck() {
  return (
    <Section>
      <SectionHeader eyebrow="14 checks" title="What Launch Check looks at" />
      <CheckGrid />
    </Section>
  );
}
