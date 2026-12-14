import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertOctagon, CheckCircle2, Info, Loader2, ScanSearch, Search, Sparkles, Trash2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScoreRing } from "@/components/marketing/ScoreRing";
import { SeverityPill } from "@/components/marketing/SeverityPill";
import { EmptyState } from "@/components/app/states";
import { scanCategoryLabels, scanService } from "@/services";
import { useScanRunner } from "@/features/launch-check/scan-runner";
import { timeAgo } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { ConsoleLog, Severity } from "@/types";
import { useBuilder } from "../store";
import { useStrings } from "@/i18n";

export function LaunchCheckTab() {
  const strings = useStrings();
  const tr = strings.builderTabs.check;
  const note = strings.launchCheckNote;
  const { project, s, update, log } = useBuilder();
  const start = useScanRunner((r) => r.start);
  const [scanId, setScanId] = useState<string | null>(null);
  const progress = useScanRunner((r) => (scanId ? r.running[scanId] : undefined));

  // When the background scan finishes, copy its summary into the builder.
  useEffect(() => {
    if (!scanId || progress) return;
    scanService.getScan(scanId).then((report) => {
      const scan = report?.scan;
      if (scan?.status === "completed" && scan.counts) {
        update((d) => (d.check = { scanId: scan.id, score: scan.score ?? 0, counts: scan.counts!, at: scan.startedAt }));
        log("info", tr.finished(scan.score ?? 0), "launch-check");
      }
      setScanId(null);
    });
  }, [scanId, progress, update, log, tr]);

  if (!project || !s) return null;

  const run = async () => setScanId(await start(project.id));

  if (scanId) {
    const done = progress?.done ?? 0;
    return (
      <div className="mx-auto max-w-md p-6" aria-live="polite">
        <h2 className="font-semibold">{tr.running}</h2>
        <p className="text-sm text-muted-foreground">{tr.soFar(progress?.found ?? 0, Math.max(1, 7 - done))}</p>
        <ul className="mt-4 space-y-2">
          {scanCategoryLabels.map((c, i) => (
            <li key={c} className="flex items-center gap-2 rounded-input border p-2.5 text-sm">
              {i < done ? <CheckCircle2 className="size-4 text-severity-pass" aria-hidden /> : i === done ? <Loader2 className="size-4 animate-spin text-primary" aria-hidden /> : <span className="size-4 rounded-full border" aria-hidden />}
              <span className={cn(i > done && "text-muted-foreground")}>{c}</span>
              <span className="sr-only">{i < done ? tr.done : i === done ? tr.runningStep : tr.queued}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (!s.check) {
    return (
      <EmptyState className="m-6" title={tr.emptyTitle} body={tr.emptyBody}>
        <Button onClick={run}>
          <ScanSearch aria-hidden /> {tr.run}
        </Button>
      </EmptyState>
    );
  }

  const c = s.check;
  return (
    <div className="mx-auto max-w-2xl space-y-5 p-6">
      <div className="flex flex-wrap items-center gap-6">
        <ScoreRing score={c.score} size={120} />
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {(["critical", "high", "medium", "low"] as Severity[]).map((sev) => (
              <span key={sev} className="flex items-center gap-1">
                <SeverityPill severity={sev} /> <span className="text-sm font-semibold tabular-nums">{c.counts[sev]}</span>
              </span>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">{tr.last(timeAgo(c.at))}</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={run}>
              <ScanSearch aria-hidden /> {tr.run}
            </Button>
            <Button size="sm" variant="secondary" asChild>
              <Link to={`/app/projects/${project.id}/check/${c.scanId}`}>{tr.full}</Link>
            </Button>
          </div>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

const levelIcon = { info: Info, warn: TriangleAlert, error: AlertOctagon };
const levelCls = { info: "text-severity-low", warn: "text-severity-medium", error: "text-severity-critical" };

export function ConsoleTab() {
  const strings = useStrings();
  const tr = strings.builderTabs.console;
  const fixPrompt = strings.builderTabs.preview.fixPrompt;
  const { s, update, ask, openFile } = useBuilder();
  const [levels, setLevels] = useState<Set<ConsoleLog["level"]>>(new Set(["info", "warn", "error"]));
  const [query, setQuery] = useState("");
  const logs = useMemo(() => {
    const q = query.toLowerCase();
    return (s?.logs ?? []).filter((l) => levels.has(l.level) && (!q || l.message.toLowerCase().includes(q)));
  }, [s?.logs, levels, query]);
  if (!s) return null;

  const toggle = (l: ConsoleLog["level"]) =>
    setLevels((cur) => {
      const n = new Set(cur);
      n.has(l) ? n.delete(l) : n.add(l);
      return n;
    });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b p-2">
        {(["info", "warn", "error"] as const).map((l) => (
          <button key={l} type="button" aria-pressed={levels.has(l)} onClick={() => toggle(l)} className={cn("rounded-pill border px-2.5 py-1 text-xs", levels.has(l) ? "border-primary/50 bg-primary/10 text-primary" : "text-muted-foreground")}>
            {tr.levels[l]} ({s.logs.filter((x) => x.level === l).length})
          </button>
        ))}
        <div className="relative ml-auto">
          <Search className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <label htmlFor="log-search" className="sr-only">{tr.search}</label>
          <input id="log-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tr.search} className="h-8 w-44 rounded-input border bg-background pl-7 pr-2 text-xs" />
        </div>
        <Button size="sm" variant="ghost" className="h-8" onClick={() => update((d) => (d.logs = []))}>
          <Trash2 aria-hidden /> {tr.clear}
        </Button>
      </div>
      <ol className="min-h-0 flex-1 overflow-y-auto font-mono text-xs" aria-live="polite">
        {logs.length === 0 && <li className="p-4 font-sans text-sm text-muted-foreground">{tr.empty}</li>}
        {logs.map((l) => {
          const Icon = levelIcon[l.level];
          const file = l.source?.split(":")[0];
          return (
            <li key={l.id} className={cn("flex items-start gap-2 border-b px-3 py-2", l.level === "error" && "bg-severity-critical/5")}>
              <Icon className={cn("mt-0.5 size-3.5 shrink-0", levelCls[l.level])} aria-label={tr.levels[l.level]} />
              <span className="shrink-0 text-muted-foreground">{new Date(l.at).toLocaleTimeString()}</span>
              <span className="min-w-0 flex-1 break-words">{l.message}</span>
              {file && s.files.some((f) => f.path === file) ? (
                <button type="button" onClick={() => openFile(file)} className="shrink-0 text-primary hover:underline">{l.source}</button>
              ) : (
                l.source && <span className="shrink-0 text-muted-foreground">{l.source}</span>
              )}
              {l.level === "error" && (
                <button type="button" onClick={() => ask(fixPrompt(l.message), true)} className="flex shrink-0 items-center gap-1 font-sans font-medium text-primary hover:underline">
                  <Sparkles className="size-3" aria-hidden /> {tr.fix}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
