import { lazy, Suspense, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Copy, Download, Info, RotateCw, Sparkles } from "lucide-react";
import { toast } from "@/lib/toast";
import { useQueryClient } from "@tanstack/react-query";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Card, Select, Skeleton } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/overlays";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/menus";
import { ErrorState } from "@/components/app/states";
import { SourceBadge } from "@/components/app/badges";
import { AppNotFoundPage } from "@/pages/app/AppNotFoundPage";
import { builderService, scanService } from "@/services";
import { templateByKey, templateKeyOf } from "@/mocks/launch/findings";
import { USE_MOCKS } from "@/lib/api-client";
import { formatDate } from "@/lib/date";
import type { Finding } from "@/types";
import { scanKeys, useIgnoreFinding, useScanReport, useSetFindingStatus } from "./queries";
import { useScanRunner } from "./scan-runner";
import { RunView } from "./RunView";
import { ScoreSection } from "./report/ScoreSection";
import { FindingsSection } from "./report/FindingsSection";
import { BadgeSection } from "./report/BadgeSection";
import { RescanCard } from "./report/RescanCard";
import { FixDrawer } from "./report/FixDrawer";
import { IgnoreDialog } from "./report/FindingCard";
import { useStrings } from "@/i18n";
import { site } from "@/config/site";

const HistoryChart = lazy(() => import("./report/HistoryChart"));

export default function ReportPage() {
  const tr = useStrings().checks.report;
  const { id: projectId = "", scanId = "" } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data, isPending, isError, refetch } = useScanReport(scanId);
  const start = useScanRunner((s) => s.start);
  const isRunningHere = useScanRunner((s) => !!s.running[scanId]);
  const ignore = useIgnoreFinding(scanId);
  const setStatus = useSetFindingStatus(scanId);
  const [fixing, setFixing] = useState<{ findings: Finding[]; batch: boolean }>({ findings: [], batch: false });
  const [ignoring, setIgnoring] = useState<Finding | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
  const [rechecking, setRechecking] = useState(false);
  const [compareId, setCompareId] = useState<string>();

  if (isPending) return <div className="mx-auto max-w-6xl space-y-4 p-6" aria-busy="true"><Skeleton className="h-10 w-72" /><Skeleton className="h-56" /><Skeleton className="h-96" /></div>;
  if (isError) return <div className="mx-auto max-w-xl p-6"><ErrorState onRetry={() => refetch()} /></div>;
  if (!data || data.scan.projectId !== projectId) return <AppNotFoundPage what="page" />;

  const { scan, findings, history } = data;
  if (scan.status === "running") {
    return (
      <div className="p-4 sm:p-6">
        <Seo title={tr.runningSeo} description={tr.runningDesc} noindex />
        {isRunningHere ? <RunView scanId={scan.id} projectName={scan.projectName} /> : <ErrorState message={tr.stoppedOnReload} onRetry={() => rescan()} />}
      </div>
    );
  }
  if (scan.status === "failed") {
    return <div className="mx-auto max-w-xl p-6"><ErrorState message={tr.couldNotFinish} onRetry={() => rescan()} /></div>;
  }

  const previous = history.filter((h) => h.id !== scan.id && h.startedAt < scan.startedAt);
  const compareTo = history.find((h) => h.id === (compareId ?? previous.at(-1)?.id));
  const openCritical = findings.filter((f) => f.status === "open" && f.severity === "critical");
  // On the server each fix uses one AI fix from the plan; the demo data has a credit cost per finding.
  const batchCredits = USE_MOCKS ? openCritical.reduce((sum, f) => sum + templateByKey(templateKeyOf(f.id)).fix.credits, 0) : openCritical.length;

  async function rescan() {
    const id = await start(projectId);
    navigate(`/app/projects/${projectId}/check/${id}`);
  }

  const onFixed = (findingId: string, applied: boolean) => {
    setRechecking(true);
    setStatus.mutate(
      { id: findingId, status: "fixed" },
      {
        onSettled: () => setTimeout(() => setRechecking(false), 900),
        onSuccess: () => {
          if (!applied) return toast.success(tr.requestOpened(scan.source === "gitlab"), { description: tr.requestOpenedDesc(scan.source === "gitlab") });
          // The server saves the fix as a builder version itself.
          if (USE_MOCKS) builderService.addExternalVersion(projectId, tr.appliedVersion(templateByKey(templateKeyOf(findingId)).title)).catch(() => undefined);
          toast.success(tr.applied, {
            description: tr.appliedDesc,
            // On the server the code itself changed; undo there is restoring the previous builder version.
            ...(USE_MOCKS ? { action: { label: tr.undo, onClick: () => setStatus.mutate({ id: findingId, status: "open" }) } } : {}),
          });
        },
      },
    );
  };

  const reportLink = `${site.url}/r/${scan.id}`;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <Seo title={tr.seoTitle(scan.projectName)} description={tr.seoDesc} noindex />
      <div>
        <Link to="/app/checks" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" aria-hidden /> {tr.back}</Link>
        <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{scan.projectName}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <SourceBadge source={scan.source} /> {tr.scanned(formatDate(scan.startedAt), scan.durationSec ?? 48)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {previous.length > 0 && (
              <Select aria-label={tr.compareWith} value={compareTo?.id ?? ""} onChange={(e) => setCompareId(e.target.value)} className="h-9 w-auto">
                {previous.map((p) => <option key={p.id} value={p.id}>{tr.compareOption(formatDate(p.startedAt), p.score)}</option>)}
              </Select>
            )}
            <Button size="sm" variant="secondary" onClick={rescan}><RotateCw aria-hidden /> {tr.rescan}</Button>
            <Button
              size="sm"
              variant="secondary"
              loading={pdfBusy}
              disabled={scan.status !== "completed"}
              onClick={async () => {
                setPdfBusy(true);
                try {
                  const file = await scanService.downloadPdf(scan.id);
                  toast.success(tr.pdfReady, { description: file ? file.fileName : tr.pdfMock });
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : tr.pdfFailed);
                } finally {
                  setPdfBusy(false);
                }
              }}
            >
              <Download aria-hidden /> {tr.exportPdf}
            </Button>
            <Popover>
              <PopoverTrigger asChild><Button size="sm" variant="secondary">{tr.share}</Button></PopoverTrigger>
              <PopoverContent>
                <label className="flex items-center justify-between gap-3 text-sm">
                  {tr.publicLink}
                  <input type="checkbox" checked={!!scan.publicLink} onChange={(e) => scanService.setPublicLink(scan.id, e.target.checked).then(() => qc.invalidateQueries({ queryKey: scanKeys.report(scan.id) }))} />
                </label>
                {scan.publicLink && (
                  <div className="mt-3 flex items-center gap-1 rounded-input border bg-surface p-1 pl-2">
                    <span className="flex-1 truncate font-mono text-xs">{reportLink}</span>
                    <Button size="sm" variant="ghost" className="h-7" onClick={() => navigator.clipboard?.writeText(reportLink).then(() => toast.success(tr.linkCopied))}><Copy aria-hidden /></Button>
                  </div>
                )}
                <p className="mt-2 text-xs text-muted-foreground">{tr.shareNote}</p>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </div>

      <ScoreSection scan={scan} compareTo={compareTo} rechecking={rechecking} />

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setConfirmAll(true)} disabled={openCritical.length === 0}><Sparkles aria-hidden /> {tr.fixAll(openCritical.length)}</Button>
      </div>

      <FindingsSection
        findings={findings}
        onFix={(f) => setFixing({ findings: [f], batch: false })}
        onIgnore={setIgnoring}
        onReopen={(f) => setStatus.mutate({ id: f.id, status: "open" })}
      />

      {history.length > 1 && (
        <Card className="p-6">
          <h2 className="mb-3 font-semibold">{tr.history}</h2>
          <Suspense fallback={<Skeleton className="h-56" />}><HistoryChart history={history} currentId={scan.id} /></Suspense>
        </Card>
      )}

      <RescanCard projectId={projectId} />

      <BadgeSection scan={scan} />

      <p className="flex items-center gap-2 text-sm text-muted-foreground"><Info className="size-4 shrink-0" aria-hidden /> {tr.disclaimer}</p>

      <Dialog open={confirmAll} onOpenChange={setConfirmAll}>
        <DialogContent>
          <DialogTitle>{tr.confirmTitle(openCritical.length)}</DialogTitle>
          <DialogDescription className="mt-2">
            {tr.confirmBody(batchCredits)} {scan.source === "built" ? tr.confirmBuilt : tr.confirmRepo(scan.source === "gitlab")}
          </DialogDescription>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmAll(false)}>{tr.cancel}</Button>
            <Button onClick={() => (setConfirmAll(false), setFixing({ findings: openCritical, batch: true }))}>{tr.start(batchCredits)}</Button>
          </div>
        </DialogContent>
      </Dialog>
      <FixDrawer findings={fixing.findings} batch={fixing.batch} gitlab={scan.source === "gitlab"} onClose={() => setFixing({ findings: [], batch: false })} onFixed={onFixed} />
      <IgnoreDialog finding={ignoring} onClose={() => setIgnoring(null)} onConfirm={(reason) => (ignoring && ignore.mutate({ id: ignoring.id, reason }), setIgnoring(null))} />
    </div>
  );
}
