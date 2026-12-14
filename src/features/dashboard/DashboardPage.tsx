import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";
import { CardsSkeleton, EmptyState, ErrorState } from "@/components/app/states";
import { useProjects } from "@/features/app/queries";
import { ProjectCard } from "@/features/projects/ProjectCard";
import { firstName, useSession } from "@/hooks/use-session";
import { useState } from "react";
import { storage } from "@/lib/storage";
import { ActivityFeed, CheckMark, PlanUsageCard, QuickActions, RecentChecks } from "./dashboard-cards";
import { useStrings } from "@/i18n";

const checklist = [
  { id: "scan", to: "/app/checks?new=1" },
  { id: "critical", to: "/app/checks" },
  { id: "github", to: "/app/settings?tab=integrations" },
  { id: "database", to: "/app/settings?tab=integrations" },
  { id: "domain", to: "/app/projects" },
  { id: "publish", to: "/app/projects" },
] as const;
const CHECK_KEY = "sr-launch-checklist";

function LaunchChecklist() {
  const tr = useStrings().dashboard.checklist;
  const [done, setDone] = useState<string[]>(() => storage.get(CHECK_KEY, ["scan", "github"]));
  const pct = Math.round((done.length / checklist.length) * 100);
  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((d) => d !== id) : [...done, id];
    setDone(next);
    storage.set(CHECK_KEY, next);
  };

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{tr.title}</h2>
        <span className="text-sm font-semibold tabular-nums text-primary">{pct}%</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-pill bg-muted" role="progressbar" aria-label={tr.progress} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-pill bg-severity-pass transition-all duration-300" style={{ width: `${pct}%` }} />
      </div>
      <ul className="mt-4 space-y-1">
        {checklist.map((item) => {
          const on = done.includes(item.id);
          return (
            <li key={item.id} className="flex items-center gap-3 rounded-input px-1 py-1.5">
              <button type="button" role="checkbox" aria-checked={on} aria-label={tr.items[item.id]} onClick={() => toggle(item.id)} className="rounded-full">
                <CheckMark on={on} />
              </button>
              <Link to={item.to} className={on ? "text-sm text-muted-foreground line-through" : "text-sm hover:text-primary"}>
                {tr.items[item.id]}
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function RecentProjects() {
  const tr = useStrings().dashboard.recent;
  const { data, isPending, isError, refetch } = useProjects();
  return (
    <section aria-labelledby="recent-projects">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="recent-projects" className="font-semibold">
          {tr.title}
        </h2>
        <Link to="/app/projects" className="text-sm font-medium text-primary hover:underline">
          {tr.all}
        </Link>
      </div>
      {isPending ? (
        <CardsSkeleton />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : data.length === 0 ? (
        <EmptyState title={tr.emptyTitle} body={tr.emptyBody}>
          <Button size="sm" asChild>
            <Link to="/app/new">
              <Plus aria-hidden /> {tr.newApp}
            </Link>
          </Button>
          <Button size="sm" variant="secondary" asChild>
            <Link to="/app/import">{tr.import}</Link>
          </Button>
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
          {data.slice(0, 4).map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      )}
    </section>
  );
}

export default function DashboardPage() {
  const tr = useStrings().dashboard;
  const user = useSession((s) => s.user);
  const { data: projects } = useProjects();
  const attention = projects?.filter((p) => p.status === "needs_attention").length ?? 0;
  const status =
    projects === undefined
      ? tr.loading
      : projects.length === 0
        ? tr.noProjectsYet
        : attention > 0
          ? tr.attention(attention)
          : tr.healthy;

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-4 sm:p-6">
      <Seo title={tr.seoTitle} description={tr.seoDesc} noindex />
      <div className="dashboard-welcome relative overflow-hidden rounded-card border p-6 sm:p-8">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-primary">{tr.eyebrow}</p>
        <h1 className="text-3xl font-bold tracking-[-0.045em] sm:text-4xl">{tr.hello(firstName(user))}</h1>
        <p className="mt-1 text-muted-foreground" aria-live="polite">
          {attention > 0 ? (
            <Link to="/app/projects?status=needs_attention" className="font-medium text-severity-high underline-offset-4 hover:underline">
              {status} {tr.review(attention)}
            </Link>
          ) : (
            status
          )}
        </p>
      </div>
      <QuickActions />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          <RecentProjects />
          <RecentChecks />
        </div>
        <div className="space-y-6">
          <PlanUsageCard />
          <LaunchChecklist />
          <ActivityFeed />
        </div>
      </div>
    </div>
  );
}
