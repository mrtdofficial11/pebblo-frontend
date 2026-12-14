import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CalendarClock, Import, Loader2, Play, RotateCw, ScanSearch } from "lucide-react";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Select, Skeleton } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/overlays";
import { EmptyState, ErrorState, PageHeader } from "@/components/app/states";
import { ScorePill, SourceBadge } from "@/components/app/badges";
import { useProjects } from "@/features/app/queries";
import { formatDate } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { ScanRecord, Severity } from "@/types";
import { useScans } from "./queries";
import { useScanRunner } from "./scan-runner";
import { useRescanSchedules } from "./report/RescanCard";
import { scanCategoryLabels } from "@/services";
import { useStrings } from "@/i18n";

const sevText: Record<Severity, string> = { critical: "text-severity-critical", high: "text-severity-high", medium: "text-severity-medium", low: "text-severity-low" };

function NewCheckDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const tr = useStrings().checks.dialog;
  const { data: projects, isPending } = useProjects();
  const start = useScanRunner((s) => s.start);
  const navigate = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  const run = async (projectId: string) => {
    setBusy(projectId);
    const id = await start(projectId).finally(() => setBusy(null));
    onOpenChange(false);
    navigate(`/app/projects/${projectId}/check/${id}`);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{tr.title}</DialogTitle>
        <DialogDescription className="mt-1">{tr.body}</DialogDescription>
        <ul className="mt-4 max-h-72 space-y-1 overflow-y-auto">
          {isPending
            ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-12" />)
            : projects?.map((p) => (
                <li key={p.id}>
                  <button type="button" disabled={!!busy} onClick={() => run(p.id)} className="flex w-full items-center justify-between gap-3 rounded-input border p-3 text-left hover:border-primary/60 disabled:opacity-60">
                    <span className="font-medium">{p.name}</span>
                    {busy === p.id ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ScorePill score={p.latestScore} />}
                  </button>
                </li>
              ))}
        </ul>
        <Button variant="secondary" className="mt-4 w-full" asChild>
          <Link to="/app/import" onClick={() => onOpenChange(false)}><Import aria-hidden /> {tr.importInstead}</Link>
        </Button>
      </DialogContent>
    </Dialog>
  );
}

export default function ChecksPage() {
  const tr = useStrings().checks;
  const { data, isPending, isError, refetch } = useScans();
  const start = useScanRunner((s) => s.start);
  const running = useScanRunner((s) => s.running);
  const navigate = useNavigate();
  const [project, setProject] = useState("all");
  const [range, setRange] = useState<"7" | "30" | "all">("all");
  const [sort, setSort] = useState<"date" | "score">("date");
  // ?new=1 (from "Run a Launch Check" buttons) opens the project picker straight away.
  const [params, setParams] = useSearchParams();
  const [dialog, setDialogState] = useState(params.get("new") === "1");
  const setDialog = (open: boolean) => {
    setDialogState(open);
    if (!open && params.has("new")) setParams({}, { replace: true });
  };

  const projects = useMemo(() => [...new Map((data ?? []).map((s) => [s.projectId, s.projectName])).entries()], [data]);
  const weekly = new Set((useRescanSchedules().data ?? []).filter((x) => x.enabled).map((x) => x.projectId));
  const rows = useMemo(() => {
    const since = range === "all" ? 0 : Date.now() - Number(range) * 86_400_000;
    const list = (data ?? []).filter((s) => (project === "all" || s.projectId === project) && new Date(s.startedAt).getTime() >= since);
    return sort === "score" ? [...list].sort((a, b) => (b.score ?? -1) - (a.score ?? -1)) : list;
  }, [data, project, range, sort]);

  const rescan = async (s: ScanRecord) => {
    const id = await start(s.projectId);
    navigate(`/app/projects/${s.projectId}/check/${id}`);
  };

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <Seo title={tr.seoTitle} description={tr.seoDesc} noindex />
      <PageHeader title={tr.title} description={tr.intro} actions={<Button onClick={() => setDialog(true)}><Play aria-hidden /> {tr.runNew}</Button>} />
      <div className="mb-4 grid grid-cols-1 gap-2 sm:flex">
        <Select aria-label={tr.project} value={project} onChange={(e) => setProject(e.target.value)} className="sm:w-56">
          <option value="all">{tr.allProjects}</option>
          {projects.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </Select>
        <Select aria-label={tr.dateRange} value={range} onChange={(e) => setRange(e.target.value as typeof range)} className="sm:w-44">
          <option value="7">{tr.ranges["7"]}</option>
          <option value="30">{tr.ranges["30"]}</option>
          <option value="all">{tr.ranges.all}</option>
        </Select>
        <Select aria-label={tr.sortBy} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="sm:w-44">
          <option value="date">{tr.sorts.date}</option>
          <option value="score">{tr.sorts.score}</option>
        </Select>
      </div>

      {isPending ? (
        <div className="space-y-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState title={data.length ? tr.noMatchTitle : tr.firstTitle} body={data.length ? tr.noMatchBody : tr.firstBody}>
          <Button onClick={() => setDialog(true)}><ScanSearch aria-hidden /> {tr.firstTitle}</Button>
        </EmptyState>
      ) : (
        <div className="relative overflow-x-auto rounded-card border">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">{tr.cols.project}</th>
                <th scope="col" className="hidden px-2 py-2 font-medium md:table-cell">{tr.cols.source}</th>
                <th scope="col" className="px-2 py-2 font-medium">{tr.cols.score}</th>
                <th scope="col" className="hidden px-2 py-2 font-medium sm:table-cell"><abbr title={tr.cols.severities}>C / H / M / L</abbr></th>
                <th scope="col" className="px-2 py-2 font-medium">{tr.cols.status}</th>
                <th scope="col" className="hidden px-2 py-2 font-medium lg:table-cell">{tr.cols.date}</th>
                <th scope="col" className="px-4 py-2"><span className="sr-only">{tr.cols.actions}</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const isRunning = s.status === "running";
                return (
                  <tr key={s.id} className="border-t">
                    <td className="px-4 py-3 font-medium">
                      {s.projectName}
                      {weekly.has(s.projectId) && (
                        <span className="ml-2 inline-flex items-center gap-1 rounded-pill bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary" title={tr.weeklyHint}>
                          <CalendarClock className="size-3" aria-hidden /> {tr.weekly}
                        </span>
                      )}
                    </td>
                    <td className="hidden px-2 py-3 md:table-cell"><SourceBadge source={s.source} /></td>
                    <td className="px-2 py-3">{s.status === "completed" ? <ScorePill score={s.score} /> : "—"}</td>
                    <td className="hidden px-2 py-3 font-mono text-xs sm:table-cell">
                      {s.counts ? (["critical", "high", "medium", "low"] as Severity[]).map((k, i) => (
                        <span key={k} className={cn(s.counts![k] > 0 && sevText[k], s.counts![k] > 0 && "font-semibold")}>{i ? " / " : ""}{s.counts![k]}</span>
                      )) : "—"}
                    </td>
                    <td className="px-2 py-3">
                      <span className={cn("inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-xs font-medium", isRunning ? "bg-primary/10 text-primary" : s.status === "failed" ? "bg-severity-critical/10 text-severity-critical" : "bg-muted text-muted-foreground")}>
                        {isRunning && <Loader2 className="size-3 animate-spin" aria-hidden />}
                        {isRunning ? tr.running(running[s.id] ? `${running[s.id].done}/${scanCategoryLabels.length}` : "") : s.status === "failed" ? tr.failed : tr.completed}
                      </span>
                    </td>
                    <td className="hidden px-2 py-3 text-muted-foreground lg:table-cell">{formatDate(s.startedAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <Link to={`/app/projects/${s.projectId}/check/${s.id}`} className="font-medium text-primary hover:underline">{tr.view}<span className="sr-only">{tr.scanOf(s.projectName)}</span></Link>
                      <button type="button" onClick={() => rescan(s)} disabled={isRunning} className="ml-3 inline-flex items-center gap-1 font-medium text-muted-foreground hover:text-foreground disabled:opacity-40">
                        <RotateCw className="size-3.5" aria-hidden /> {tr.rescan}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <NewCheckDialog open={dialog} onOpenChange={setDialog} />
    </div>
  );
}
