import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Copy, ExternalLink, GitPullRequest, Loader2, RotateCcw, Wand2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/overlays";
import { SeverityPill } from "@/components/marketing/SeverityPill";
import { SideBySideDiff } from "@/components/app/SideBySideDiff";
import { fixService, fixSteps, type GeneratedFix } from "@/services";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import type { Finding } from "@/types";
import { BatchQueue } from "./BatchQueue";
import { useStrings } from "@/i18n";

const riskCls = { low: "text-severity-pass", medium: "text-severity-medium", high: "text-severity-critical" };

type Phase = { kind: "working"; step: number } | { kind: "ready"; fix: GeneratedFix } | { kind: "failed"; message: string } | { kind: "done"; fix: GeneratedFix };

function SingleFix({ finding, gitlab, onFixed, onClose }: { finding: Finding; gitlab: boolean; onFixed: (id: string, applied: boolean) => void; onClose: () => void }) {
  // GitLab calls them merge requests.
  const tr = useStrings().checks.fix;
  const req = tr.req(gitlab);
  const Req = tr.Req(gitlab);
  const [phase, setPhase] = useState<Phase>({ kind: "working", step: 0 });
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController>(undefined);

  const generate = useCallback(() => {
    abort.current?.abort();
    abort.current = new AbortController();
    setPhase({ kind: "working", step: 0 });
    fixService
      .generateFix(finding.id, (step) => setPhase({ kind: "working", step }), abort.current.signal)
      .then((fix) => setPhase({ kind: "ready", fix }))
      .catch((e) => {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setPhase({ kind: "failed", message: e instanceof Error ? e.message : tr.noSafeFix });
      });
  }, [finding.id, tr.noSafeFix]);

  useEffect(() => {
    trackEvent("fix_opened", { finding: finding.id });
    generate();
    return () => abort.current?.abort();
  }, [generate, finding.id]);

  const ship = async (fix: GeneratedFix) => {
    setBusy(true);
    try {
      if (fix.isImported) {
        const pr = await fixService.openPullRequest(fix);
        setPhase({ kind: "done", fix: { ...fix, status: "pr_opened", pullRequest: pr } });
        onFixed(finding.id, false);
      } else {
        await fixService.applyFix(fix);
        setPhase({ kind: "done", fix: { ...fix, status: "applied" } });
        onFixed(finding.id, true);
      }
    } catch {
      toast.error(tr.failedToast);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ol className="grid grid-cols-4 gap-1" aria-label={tr.progress}>
        {fixSteps.map((s, i) => {
          const reached = phase.kind !== "working" ? phase.kind !== "failed" || i < 2 : i <= phase.step;
          return (
            <li key={s} className="space-y-1">
              <div className={cn("h-1.5 rounded-pill transition-colors", reached ? (phase.kind === "failed" && i >= 1 ? "bg-severity-critical" : "bg-primary") : "bg-muted")} />
              <p className="text-[11px] leading-tight text-muted-foreground">{s}</p>
            </li>
          );
        })}
      </ol>

      {phase.kind === "working" && (
        <p className="flex items-center gap-2 text-sm" aria-live="polite">
          <Loader2 className="size-4 animate-spin text-primary" aria-hidden /> {fixSteps[phase.step]}…
        </p>
      )}

      {phase.kind === "failed" && (
        <div className="rounded-card border border-severity-critical/40 bg-severity-critical/5 p-4" role="alert">
          <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-4 text-severity-critical" aria-hidden /> {tr.noSafeTitle}</p>
          <p className="mt-1 text-sm text-muted-foreground">{phase.message} {tr.noCharge}</p>
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="secondary" onClick={generate}><RotateCcw aria-hidden /> {tr.tryAgain}</Button>
          </div>
        </div>
      )}

      {(phase.kind === "ready" || phase.kind === "done") && (
        <>
          <p className="text-sm">{phase.fix.explanation}</p>
          <dl className="grid grid-cols-3 gap-3 text-sm">
            <div className="rounded-input border p-3"><dt className="text-xs text-muted-foreground">{tr.risk}</dt><dd className={cn("font-semibold", riskCls[phase.fix.risk])}>{tr.risks[phase.fix.risk]}</dd></div>
            <div className="rounded-input border p-3"><dt className="text-xs text-muted-foreground">{tr.files}</dt><dd className="truncate font-mono text-xs font-semibold">{phase.fix.files.join(", ")}</dd></div>
            <div className="rounded-input border p-3"><dt className="text-xs text-muted-foreground">{tr.cost}</dt><dd className="font-semibold">{tr.credits(phase.fix.credits)}</dd></div>
          </dl>
          <p className="text-xs text-muted-foreground"><strong>{tr.whyRisk}</strong> {phase.fix.plan.riskReason}</p>
          <SideBySideDiff before={phase.fix.plan.before} after={phase.fix.plan.after} file={phase.fix.plan.file} />
        </>
      )}

      {phase.kind === "ready" && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => ship(phase.fix)} loading={busy}>
            {phase.fix.isImported ? <><GitPullRequest aria-hidden /> {tr.open(req)}</> : <><Wand2 aria-hidden /> {tr.apply}</>}
          </Button>
          <Button variant="secondary" onClick={() => navigator.clipboard?.writeText(phase.fix.diff).then(() => toast.success(tr.patchCopied))}><Copy aria-hidden /> {tr.copyPatch}</Button>
          <Button variant="ghost" onClick={onClose}>{tr.discard}</Button>
        </div>
      )}

      {phase.kind === "done" && (
        <div className="rounded-card border border-severity-pass/40 bg-severity-pass/5 p-4" role="status">
          {phase.fix.pullRequest ? (
            <>
              <p className="flex items-center gap-2 font-semibold"><GitPullRequest className="size-4 text-severity-pass" aria-hidden /> {tr.isOpen(Req, `${gitlab ? "!" : "#"}${phase.fix.pullRequest.number}`)}</p>
              <p className="mt-1 text-sm">{tr.fixLine(finding.title)}</p>
              <p className="mt-1 font-mono text-xs text-muted-foreground">{tr.branch(finding.id.split(":")[1])}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" asChild><a href={phase.fix.pullRequest.url} target="_blank" rel="noreferrer"><ExternalLink aria-hidden /> {tr.viewOn(gitlab ? "GitLab" : "GitHub")}</a></Button>
                <Button size="sm" variant="ghost" onClick={() => toast(tr.isOpen(Req, ""), { description: tr.reviewing })}>{tr.checkStatus}</Button>
              </div>
            </>
          ) : (
            <p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="size-4 text-severity-pass" aria-hidden /> {tr.appliedVersion}</p>
          )}
          <Button size="sm" className="mt-3" onClick={onClose}>{tr.done}</Button>
        </div>
      )}
    </div>
  );
}

export function FixDrawer({
  findings,
  batch,
  gitlab = false,
  onClose,
  onFixed,
}: {
  findings: Finding[];
  batch: boolean;
  /** The project came from GitLab, so fixes are merge requests. */
  gitlab?: boolean;
  onClose: () => void;
  onFixed: (findingId: string, applied: boolean) => void;
}) {
  const tr = useStrings().checks.fix;
  const open = findings.length > 0;
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent side="right" className="w-full max-w-2xl">
        {open && (
          <>
            <DialogTitle>{batch ? tr.batchTitle(findings.length) : tr.single}</DialogTitle>
            {!batch && (
              <DialogDescription className="mt-2 flex flex-wrap items-center gap-2">
                <SeverityPill severity={findings[0].severity} /> {findings[0].title}
              </DialogDescription>
            )}
            <div className="mt-5">
              {batch ? (
                <BatchQueue findings={findings} onFixed={onFixed} onClose={onClose} />
              ) : (
                <SingleFix key={findings[0].id} finding={findings[0]} gitlab={gitlab} onFixed={onFixed} onClose={onClose} />
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
