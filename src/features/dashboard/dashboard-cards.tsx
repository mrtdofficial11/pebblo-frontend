import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight, Check, GitPullRequest, Globe, Hammer, Import, ScanSearch, Sparkles, Wrench, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/primitives";
import { EmptyState, ErrorState } from "@/components/app/states";
import { ScorePill } from "@/components/app/badges";
import { useActivity, useRecentScans, useUsage } from "@/features/app/queries";
import { plans } from "@/config/plans";
import { useSession } from "@/hooks/use-session";
import { formatDate, timeAgo } from "@/lib/date";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import type { ActivityEvent } from "@/types";
import { useStrings } from "@/i18n";

const actions = [
  { id: "build", to: "/app/new", icon: Sparkles },
  { id: "import", to: "/app/import", icon: Import },
  { id: "check", to: "/app/checks?new=1", icon: ScanSearch },
] as const;

export function QuickActions() {
  const tr = useStrings().dashboard.actions;
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {actions.map(({ id, to, icon: Icon }) => ({ to, Icon, ...tr[id] })).map(({ to, Icon, title, body }) => (
        <Link key={to} to={to} className="quick-action group rounded-card border bg-background p-6 shadow-soft transition-all hover:-translate-y-1 hover:border-primary/40">
          <span className="flex size-10 items-center justify-center rounded-input bg-primary/10 text-primary">
            <Icon className="size-5" aria-hidden />
          </span>
          <p className="mt-4 flex items-center gap-1 font-semibold">
            {title} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{body}</p>
        </Link>
      ))}
    </div>
  );
}

function Meter({ label, used, total }: { label: string; used: number; total: number | "unlimited" }) {
  const tr = useStrings().dashboard.usage;
  const pct = total === "unlimited" ? 0 : Math.min(100, Math.round((used / total) * 100));
  const tone = pct >= 100 ? "bg-severity-critical" : pct >= 80 ? "bg-severity-medium" : "bg-primary";
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span>{label}</span>
        <span className="tabular-nums text-muted-foreground">
          {total === "unlimited" ? tr.unlimited(used) : `${used} / ${total}`}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-pill bg-muted" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className={cn("h-full rounded-pill transition-all", tone)} style={{ width: total === "unlimited" ? "100%" : `${pct}%`, opacity: total === "unlimited" ? 0.25 : 1 }} />
      </div>
    </div>
  );
}

export function PlanUsageCard() {
  const tr = useStrings().dashboard.usage;
  const user = useSession((s) => s.user);
  const { data, isPending, isError, refetch } = useUsage();
  const plan = plans.find((p) => p.id === user?.plan);

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{tr.yourPlan}</p>
          <p className="text-lg font-bold">{plan?.name ?? tr.free}</p>
        </div>
        <Button size="sm" asChild>
          <Link to="/app/billing" onClick={() => trackEvent("upgrade_clicked", { source: "dashboard" })}>
            {tr.upgrade}
          </Link>
        </Button>
      </div>
      <div className="mt-5 space-y-4">
        {isPending ? (
          <>
            <Skeleton className="h-8" />
            <Skeleton className="h-8" />
            <Skeleton className="h-8" />
          </>
        ) : isError ? (
          <ErrorState onRetry={() => refetch()} className="py-6" />
        ) : (
          <>
            <Meter label={tr.credits} used={data.credits.used} total={data.credits.total} />
            <Meter label={tr.scans} used={data.scans.used} total={data.scans.total} />
            <Meter label={tr.fixes} used={data.aiFixes.used} total={data.aiFixes.total} />
            <p className="text-xs text-muted-foreground">
              {tr.fixesLeft(data.aiFixes.total - data.aiFixes.used, formatDate(data.resetsAt))}
            </p>
          </>
        )}
      </div>
    </Card>
  );
}

export function RecentChecks() {
  const tr = useStrings().dashboard.checks;
  const { data, isPending, isError, refetch } = useRecentScans();
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-semibold">{tr.title}</h2>
        <Link to="/app/checks" className="text-sm font-medium text-primary hover:underline">
          {tr.all}
        </Link>
      </div>
      {isPending ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} className="py-6" />
      ) : data.length === 0 ? (
        <EmptyState title={tr.emptyTitle} body={tr.emptyBody} className="py-8">
          <Button size="sm" asChild>
            <Link to="/app/checks?new=1">{tr.first}</Link>
          </Button>
        </EmptyState>
      ) : (
        <div className="-mx-5 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th scope="col" className="px-5 py-2 font-medium">{tr.project}</th>
                <th scope="col" className="px-2 py-2 font-medium">{tr.score}</th>
                <th scope="col" className="px-2 py-2 font-medium">{tr.critical}</th>
                <th scope="col" className="hidden px-2 py-2 font-medium sm:table-cell">{tr.date}</th>
                <th scope="col" className="px-5 py-2"><span className="sr-only">{tr.actions}</span></th>
              </tr>
            </thead>
            <tbody>
              {data.map((s) => (
                <tr key={s.id} className="border-b last:border-0">
                  <td className="px-5 py-3 font-medium">{s.projectName}</td>
                  <td className="px-2 py-3"><ScorePill score={s.score} /></td>
                  <td className="px-2 py-3">
                    <span className={cn("inline-flex items-center gap-1 tabular-nums", s.critical > 0 ? "font-semibold text-severity-critical" : "text-muted-foreground")}>
                      {s.critical > 0 && <AlertTriangle className="size-3.5" aria-hidden />}
                      {s.critical}
                    </span>
                  </td>
                  <td className="hidden px-2 py-3 text-muted-foreground sm:table-cell">{timeAgo(s.at)}</td>
                  <td className="px-5 py-3 text-right">
                    <Link to={`/app/projects/${s.projectId}/check/${s.id}`} className="font-medium text-primary hover:underline">
                      {tr.view}<span className="sr-only">{tr.reportFor(s.projectName)}</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

const activityIcon: Record<ActivityEvent["kind"], LucideIcon> = {
  scan_finished: ScanSearch,
  fix_pr_opened: GitPullRequest,
  published: Globe,
  credits_low: AlertTriangle,
  project_created: Hammer,
  imported: Wrench,
};

export function ActivityFeed() {
  const tr = useStrings().dashboard.activity;
  const { data, isPending, isError, refetch } = useActivity();
  return (
    <Card className="p-5">
      <h2 className="mb-4 font-semibold">{tr.title}</h2>
      {isPending ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-9" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} className="py-6" />
      ) : data.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{tr.empty}</p>
      ) : (
        <ol className="space-y-4">
          {data.map((e) => {
            const Icon = activityIcon[e.kind];
            return (
              <li key={e.id} className="flex gap-3 text-sm">
                <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full bg-muted", e.kind === "credits_low" && "bg-severity-medium/10 text-severity-medium")}>
                  <Icon className="size-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p>{e.text}</p>
                  <p className="text-xs text-muted-foreground">{timeAgo(e.at)}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}

export function CheckMark({ on }: { on: boolean }) {
  return (
    <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border", on && "border-severity-pass bg-severity-pass text-white")} aria-hidden>
      {on && <Check className="size-3" />}
    </span>
  );
}
