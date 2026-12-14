import { useEffect, useRef, useState } from "react";
import { peekPendingStart, takePendingStart } from "@/lib/pending-start";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCircle2, ChevronDown, Code2, CreditCard, Database, FileCode2, Hash, KeyRound, Layers, Loader2, ScanSearch } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";
import { PageHeader } from "@/components/app/states";
import { analyzeSteps, importService } from "@/services";
import { keys } from "@/features/app/queries";
import { useScanRunner } from "@/features/launch-check/scan-runner";
import { trackEvent } from "@/lib/analytics";
import { USE_MOCKS } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { ImportInput, ImportResult, ImportSource, Project } from "@/types";
import { SourceStep } from "./SourceStep";
import { ConnectStep, repoPattern } from "./ConnectStep";
import { useGithubReturn } from "./github-return";
import { useStrings } from "@/i18n";

export default function ImportPage() {
  const tr = useStrings().importer;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const startScan = useScanRunner((s) => s.start);
  // A GitHub link pasted on the landing page skips straight to the connect step.
  const [pendingRepo] = useState(() => (peekPendingStart()?.kind === "fix" ? peekPendingStart()!.text : ""));
  useEffect(() => void takePendingStart("fix"), []);
  // Back from GitHub sign-in: show the GitHub connect step again (its repo picker opens itself).
  const [fromGithub] = useState(() => new URLSearchParams(window.location.search).get("github") === "connected");
  const [step, setStep] = useState(pendingRepo || fromGithub ? 1 : 0);
  const [source, setSource] = useState<ImportSource | undefined>(pendingRepo || fromGithub ? "github" : undefined);
  const [details, setDetails] = useState<Record<number, string>>({});
  useGithubReturn(useStrings().settingsMore.integrations.githubReturn);
  const [input, setInput] = useState<ImportInput>({ source: "github", repoUrl: pendingRepo || undefined });
  const [progress, setProgress] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ result: ImportResult; project: Project } | null>(null);
  const [starting, setStarting] = useState(false);
  const abort = useRef<AbortController>(undefined);

  const canConnect = source === "zip" ? !!input.fileName : !!source && repoPattern(source).test(input.repoUrl?.trim() ?? "");

  const analyze = async () => {
    trackEvent("import_started", { source: input.source });
    setStep(2);
    setError(null);
    setProgress(0);
    abort.current = new AbortController();
    try {
      setDetails({});
      const res = await importService.analyze(input, (i, detail) => (setProgress(i), detail && setDetails((d) => ({ ...d, [i]: detail }))), abort.current.signal);
      qc.invalidateQueries({ queryKey: keys.projects });
      setDone(res);
      setStep(3);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return setStep(1);
      setError(e instanceof Error ? e.message : tr.readFailed);
    }
  };

  const runCheck = async () => {
    if (!done) return;
    setStarting(true);
    const id = await startScan(done.project.id);
    navigate(`/app/projects/${done.project.id}/check/${id}`);
  };

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-6">
      <Seo title={tr.seoTitle} description={tr.seoDesc} noindex />
      <PageHeader title={tr.title} description={tr.intro} />

      <ol className="mb-8 grid grid-cols-4 gap-2" aria-label={tr.stepsLabel}>
        {tr.steps.map((name, i) => (
          <li key={name} aria-current={i === step ? "step" : undefined} className="space-y-1.5">
            <div className={cn("h-1.5 rounded-pill", i <= step ? "bg-primary" : "bg-muted")} />
            <p className={cn("text-xs font-medium", i === step ? "text-foreground" : "text-muted-foreground")}>
              {i + 1}. {name}
            </p>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <>
          <SourceStep value={source} onPick={(s) => (setSource(s), setInput({ source: s }))} />
          <div className="mt-6 flex justify-end">
            <Button disabled={!source} onClick={() => setStep(1)}>{tr.continue}</Button>
          </div>
        </>
      )}

      {step === 1 && source && (
        <>
          <h2 className="mb-4 text-lg font-semibold">{tr.connect(tr.sources.items[source].name)}</h2>
          <ConnectStep source={source} value={input} onChange={setInput} />
          <div className="mt-6 flex justify-between">
            <Button variant="secondary" onClick={() => setStep(0)}>{tr.back}</Button>
            <Button disabled={!canConnect} onClick={analyze}>{tr.analyze}</Button>
          </div>
        </>
      )}

      {step === 2 && (
        <Card className="p-6">
          <h2 className="text-lg font-semibold">{error ? tr.stopped : tr.analyzing}</h2>
          <ul className="mt-4 space-y-2" aria-live="polite">
            {analyzeSteps.map((s, i) => {
              const state = error && i === progress ? "failed" : i < progress ? "done" : i === progress ? "running" : "pending";
              return (
                <li key={s.label} className="rounded-input border">
                  <button type="button" disabled={state !== "done"} onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center gap-3 p-3 text-left text-sm">
                    {state === "done" ? <CheckCircle2 className="size-4 text-severity-pass" aria-hidden /> : state === "running" ? <Loader2 className="size-4 animate-spin text-primary" aria-hidden /> : state === "failed" ? <AlertTriangle className="size-4 text-severity-critical" aria-hidden /> : <span className="size-4 rounded-full border" aria-hidden />}
                    <span className={cn("flex-1", state === "pending" && "text-muted-foreground")}>{s.label}</span>
                    <span className="sr-only">{tr.states[state]}</span>
                    {state === "done" && <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", open === i && "rotate-180")} aria-hidden />}
                  </button>
                  {open === i && state === "done" && (details[i] ?? (USE_MOCKS ? s.detail : undefined)) && <p className="border-t px-10 py-2 text-xs text-muted-foreground">{details[i] ?? s.detail}</p>}
                </li>
              );
            })}
          </ul>
          {error ? (
            <div className="mt-5 rounded-card border border-severity-critical/40 bg-severity-critical/5 p-4" role="alert">
              <p className="font-semibold">{error}</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {tr.fixTips.map((t) => <li key={t}>{t}</li>)}
              </ul>
              <div className="mt-4 flex gap-2">
                <Button size="sm" onClick={analyze}>{tr.tryAgain}</Button>
                <Button size="sm" variant="secondary" onClick={() => setStep(1)}>{tr.changeSource}</Button>
              </div>
            </div>
          ) : (
            <Button variant="secondary" className="mt-5" onClick={() => abort.current?.abort()}>{tr.cancel}</Button>
          )}
        </Card>
      )}

      {step === 3 && done && (
        <div className="space-y-6">
          <p className="flex items-center gap-2 font-semibold text-severity-pass">
            <CheckCircle2 className="size-5" aria-hidden /> {tr.ready(done.project.name)}
          </p>
          <dl className="grid gap-3 sm:grid-cols-3">
            {[
              { icon: Layers, label: tr.result.framework, value: done.result.framework },
              { icon: Database, label: tr.result.database, value: done.result.database },
              { icon: KeyRound, label: tr.result.auth, value: done.result.auth },
              { icon: CreditCard, label: tr.result.payments, value: done.result.payments },
              { icon: FileCode2, label: tr.result.files, value: done.result.files.toLocaleString("en-IN") },
              { icon: Hash, label: tr.result.lines, value: done.result.lines.toLocaleString("en-IN") },
            ].map(({ icon: Icon, label, value }) => (
              <Card key={label} className="p-4">
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground"><Icon className="size-3.5" aria-hidden /> {label}</dt>
                <dd className="mt-1 font-semibold">{value}</dd>
              </Card>
            ))}
          </dl>
          <Card className="p-5">
            <h2 className="font-semibold">{tr.found}</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {done.result.found.map((f) => (
                <li key={f} className="flex gap-2"><Code2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /> {f}</li>
              ))}
            </ul>
          </Card>
          <div className="flex flex-wrap gap-2">
            <Button onClick={runCheck} loading={starting}><ScanSearch aria-hidden /> {tr.runCheck}</Button>
            <Button variant="secondary" asChild><Link to={`/app/projects/${done.project.id}`}>{tr.openBuilder}</Link></Button>
          </div>
        </div>
      )}
    </div>
  );
}
