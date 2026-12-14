import {
  Code2,
  FileDown,
  GitBranch,
  GitPullRequest,
  Globe,
  History,
  Import,
  LayoutTemplate,
  ListChecks,
  MessageSquareText,
  MousePointerClick,
  Rocket,
  ScanSearch,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Seo } from "@/components/Seo";
import { Card } from "@/components/ui/primitives";
import { PageHero, Section } from "@/components/marketing/basics";
import { FinalCta } from "@/features/marketing/home/ClosingSections";

const groups: { title: string; items: { icon: LucideIcon; title: string; body: string }[] }[] = [
  {
    title: "Build",
    items: [
      { icon: MessageSquareText, title: "Chat to build", body: "Describe what you want; the builder writes the code and explains what it did." },
      { icon: Sparkles, title: "Plan mode", body: "Talk through an idea and get a step list before spending build credits." },
      { icon: MousePointerClick, title: "Visual edit", body: "Click any element in the preview to change its text, colour or size." },
      { icon: Code2, title: "Code editor", body: "Edit files directly with a full code editor. Future AI edits include your changes." },
      { icon: LayoutTemplate, title: "Templates", body: "Start from a booking site, shop, portfolio, dashboard and more." },
    ],
  },
  {
    title: "Import and Fix",
    items: [
      { icon: Import, title: "Import from other tools", body: "Bring apps from Lovable, Bolt, Replit, v0 or any GitHub repo, or upload a ZIP." },
      { icon: ListChecks, title: "Automatic detection", body: "We find the framework, database, login and payment code before you start." },
      { icon: GitPullRequest, title: "Fixes as pull requests", body: "Review every change on GitHub. Your live app is never changed directly." },
    ],
  },
  {
    title: "Launch Check",
    items: [
      { icon: ScanSearch, title: "14 automated checks", body: "Secrets, database rules, login, payments, rate limits, input checks, headers, packages, deploy and store readiness." },
      { icon: ShieldCheck, title: "Score and history", body: "A score out of 100 with category bars and a chart of how it changes over time." },
    ],
  },
  {
    title: "Publish",
    items: [
      { icon: Rocket, title: "One-click publish", body: "Go live on a free subdomain, with a warning if critical issues are still open." },
      { icon: Globe, title: "Custom domains", body: "Connect your own domain with copy-paste DNS records and a verify button." },
      { icon: Smartphone, title: "Mobile-ready web apps", body: "Publish as a web app that installs on phones. Native apps are coming later." },
      { icon: History, title: "Version history", body: "Compare any two versions and restore with one click." },
    ],
  },
  {
    title: "Teams",
    items: [
      { icon: Users, title: "Workspaces and roles", body: "Invite teammates as owners, admins, editors or viewers." },
      { icon: GitBranch, title: "GitHub sync", body: "Keep your project in sync with a repository you own." },
      { icon: FileDown, title: "Code export", body: "Download a ZIP of your project any time, on any plan." },
    ],
  },
];

export default function FeaturesPage() {
  return (
    <>
      <Seo
        title="Features | Pebblo"
        description="Everything in Pebblo: chat-to-build, visual edit, imports from other tools, Launch Check, AI fixes as pull requests, publishing and teams."
      />
      <PageHero
        eyebrow="Features"
        title="Everything you need to build, fix and launch"
        intro="One workspace from first prompt to live app, with honest checks along the way."
      />
      {groups.map((g, i) => (
        <Section key={g.title} muted={i % 2 === 1}>
          <h2 className="mb-6 text-2xl font-bold">{g.title}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map(({ icon: Icon, title, body }) => (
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
      ))}
      <FinalCta />
    </>
  );
}
