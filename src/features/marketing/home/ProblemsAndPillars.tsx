import { Link } from "react-router-dom";
import { ArrowRight, Check, Flame, Hammer, ScanSearch, Unlock, Wrench, ZapOff } from "lucide-react";
import { Card } from "@/components/ui/primitives";
import { ScrollReveal, Section, SectionHeader } from "@/components/marketing/basics";

const problems = [
  {
    icon: Flame,
    title: "Bug loops that burn your credits",
    body: "You ask the builder to fix an error, it breaks something else, and the meter keeps running.",
  },
  {
    icon: ZapOff,
    title: "Works in preview, breaks with real users",
    body: "One user and test data hide problems that show up the day strangers arrive.",
  },
  {
    icon: Unlock,
    title: "Database and payment settings left open",
    body: "Open tables, exposed keys and unchecked webhooks are easy to miss and costly to learn about.",
  },
];

export function ProblemsStrip() {
  return (
    <Section muted>
      <SectionHeader eyebrow="Sound familiar?" title="Getting an AI-built app live is the hard part" />
      <ul className="grid gap-4 md:grid-cols-3">
        {problems.map(({ icon: Icon, title, body }) => (
          <li key={title}>
            <ScrollReveal>
              <Card className="problem-card h-full p-7">
                <span className="inline-flex size-11 items-center justify-center rounded-xl bg-severity-high/10"><Icon className="size-5 text-severity-high" aria-hidden /></span>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{body}</p>
              </Card>
            </ScrollReveal>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function MiniArt({ kind }: { kind: "build" | "import" | "check" }) {
  if (kind === "build")
    return (
      <div className="space-y-2" aria-hidden>
        <div className="h-3 w-3/4 rounded bg-primary/30" />
        <div className="h-3 w-1/2 rounded bg-primary/20" />
        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="h-8 rounded bg-primary/15" />
          <div className="h-8 rounded bg-accent/25" />
          <div className="h-8 rounded bg-primary/15" />
        </div>
      </div>
    );
  if (kind === "import")
    return (
      <div className="flex items-center gap-3" aria-hidden>
        <div className="h-14 w-12 rounded border-2 border-dashed border-primary/40" />
        <ArrowRight className="size-5 text-primary" />
        <div className="h-14 w-12 rounded bg-primary/20" />
        <Check className="size-5 text-severity-pass" />
      </div>
    );
  return (
    <div className="flex items-end gap-1.5" aria-hidden>
      {[40, 65, 50, 80, 72].map((h, i) => (
        <div key={i} className="w-5 rounded-t bg-accent/40" style={{ height: `${h * 0.6}px` }} />
      ))}
    </div>
  );
}

const pillars = [
  {
    kind: "build" as const,
    icon: Hammer,
    title: "Build",
    body: "Describe your app in plain words. See a live preview in seconds and refine it in chat.",
    bullets: ["Chat, preview and code side by side", "Cost shown before every message", "Publish to a free subdomain"],
    to: "/how-it-works",
  },
  {
    kind: "import" as const,
    icon: Wrench,
    title: "Import",
    body: "Bring an app from Lovable, Bolt, Replit, v0 or any GitHub repo. Keep your code, fix what is broken.",
    bullets: ["Read-only access to your repo", "Framework, database and payments detected", "Fixes arrive as pull requests"],
    to: "/import-and-fix",
  },
  {
    kind: "check" as const,
    icon: ScanSearch,
    title: "Launch Check",
    body: "Scan for the mistakes that hurt after launch: exposed keys, open tables, unverified payments.",
    bullets: ["14 checks in plain English", "Score out of 100 with clear next steps", "One-click fixes as pull requests"],
    to: "/launch-check",
  },
];

export function PillarsSection() {
  return (
    <Section>
      <SectionHeader eyebrow="One place" title="Three ways to get your app launch-ready" />
      <div className="grid gap-6 lg:grid-cols-3">
        {pillars.map(({ kind, icon: Icon, title, body, bullets, to }) => (
          <ScrollReveal key={title}>
            <Card className="pillar-card flex h-full flex-col p-7">
              <div className="flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-input bg-primary text-primary-foreground">
                  <Icon className="size-5" aria-hidden />
                </span>
                <MiniArt kind={kind} />
              </div>
              <h3 className="mt-6 text-2xl font-bold">{title}</h3>
              <p className="mt-2 text-muted-foreground">{body}</p>
              <ul className="mt-5 flex-1 space-y-2 text-sm">
                {bullets.map((b) => (
                  <li key={b} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-severity-pass" aria-hidden /> {b}
                  </li>
                ))}
              </ul>
              <Link to={to} className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                Learn about {title} <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Card>
          </ScrollReveal>
        ))}
      </div>
    </Section>
  );
}
