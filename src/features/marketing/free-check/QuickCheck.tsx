import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowRight, CheckCircle2, Globe, Loader2, Lock, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";
import { ScoreRing } from "@/components/marketing/ScoreRing";
import { SeverityPill } from "@/components/marketing/SeverityPill";
import { normalizeSiteUrl, quickCheckService, quickCheckSteps, type QuickCheckResult } from "@/services/quick-check.service";
import { savePendingStart } from "@/lib/pending-start";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";

type Phase = { kind: "idle" } | { kind: "running"; url: string; done: number } | { kind: "done"; result: QuickCheckResult } | { kind: "error"; message: string };

/** Free outside-only check of a live site. No account needed; the full report needs the code. */
export function QuickCheck() {
  const [params] = useSearchParams();
  const [input, setInput] = useState(params.get("url") ?? "");
  const [touched, setTouched] = useState(false);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const url = normalizeSiteUrl(input);
  const invalid = touched && input.trim() !== "" && !url;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!url || phase.kind === "running") return;
    trackEvent("cta_click", { cta: "free_check", source: "free_check_page" });
    setPhase({ kind: "running", url, done: 0 });
    try {
      const result = await quickCheckService.run(url, (done) => setPhase({ kind: "running", url, done }));
      setPhase({ kind: "done", result });
    } catch (err) {
      setPhase({ kind: "error", message: err instanceof Error ? err.message : "Something went wrong. Try again." });
    }
  };

  const fullReport = () => {
    savePendingStart({ kind: "fix", text: "" });
    trackEvent("cta_click", { cta: "free_check_full_report", source: "free_check_page" });
    window.location.assign("/app/signup");
  };

  return (
    <div className="mx-auto max-w-3xl">
      <form onSubmit={submit} noValidate className="prompt-box rounded-[1.25rem] bg-background p-2">
        <label htmlFor="site-url" className="sr-only">Your live app's address</label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-2 px-3">
            <Globe className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            <input
              id="site-url"
              type="url"
              inputMode="url"
              autoComplete="url"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onBlur={() => setTouched(true)}
              placeholder="yourapp.com or yourapp.lovable.app"
              aria-invalid={invalid}
              aria-describedby="site-url-help"
              className="h-12 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0 sm:text-lg"
            />
          </div>
          <Button type="submit" size="lg" disabled={phase.kind === "running"}>
            {phase.kind === "running" ? <Loader2 className="animate-spin" aria-hidden /> : null}
            {phase.kind === "running" ? "Checking…" : "Check my app"}
          </Button>
        </div>
      </form>
      <p id="site-url-help" className={cn("mt-2 text-center text-sm", invalid ? "text-severity-critical" : "text-muted-foreground")} aria-live="polite">
        {invalid ? "Enter a public web address, like myshop.in. For a GitHub link, use Import instead." : "Free. No sign-up. We only look at what anyone on the internet can see."}
      </p>

      <div className="mt-8" aria-live="polite">
        {phase.kind === "running" && (
          <Card className="p-6">
            <p className="font-semibold">Checking {phase.url.replace("https://", "")}</p>
            <ol className="mt-4 space-y-2 text-sm">
              {quickCheckSteps.map((s, i) => (
                <li key={s} className={cn("flex items-center gap-2", i >= phase.done && i !== phase.done && "text-muted-foreground")}>
                  {i < phase.done ? <CheckCircle2 className="size-4 text-severity-pass" aria-hidden /> : i === phase.done ? <Loader2 className="size-4 animate-spin text-primary" aria-hidden /> : <span className="size-4 rounded-full border" aria-hidden />}
                  {s}
                </li>
              ))}
            </ol>
          </Card>
        )}

        {phase.kind === "error" && (
          <Card className="border-severity-critical/40 p-6" role="alert">
            <p className="font-semibold">We could not check that site</p>
            <p className="mt-1 text-sm text-muted-foreground">{phase.message}</p>
            <Button className="mt-4" size="sm" variant="secondary" onClick={() => setPhase({ kind: "idle" })}><RotateCcw aria-hidden /> Try again</Button>
          </Card>
        )}

        {phase.kind === "done" && <Result result={phase.result} onFull={fullReport} onAgain={() => setPhase({ kind: "idle" })} />}
      </div>
    </div>
  );
}

function Result({ result, onFull, onAgain }: { result: QuickCheckResult; onFull: () => void; onAgain: () => void }) {
  const { score, findings, skipped, url } = result;
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col items-center gap-6 border-b p-6 sm:flex-row">
        <ScoreRing score={score} size={120} animate />
        <div className="text-center sm:text-left">
          <p className="text-sm text-muted-foreground">Outside check of {url.replace("https://", "")}</p>
          <h2 className="mt-1 text-2xl font-bold">{findings.length === 0 ? "Nothing found from the outside" : `${findings.length} problem${findings.length > 1 ? "s" : ""} found from the outside`}</h2>
          <p className="mt-1 text-sm text-muted-foreground">This score covers 8 of 14 checks. The rest need your code.</p>
        </div>
      </div>

      {findings.length > 0 && (
        <ul className="divide-y">
          {findings.map((f) => (
            <li key={f.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-start sm:gap-3">
              <SeverityPill severity={f.severity} className="self-start" />
              <div>
                <p className="font-medium">{f.title}</p>
                <p className="text-sm text-muted-foreground">{f.teaser}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="border-t bg-surface p-6">
        <p className="flex items-center gap-2 font-semibold"><Lock className="size-4 text-primary" aria-hidden /> Not checked yet: these need your code</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {skipped.map((s) => <li key={s} className="rounded-pill border bg-background px-3 py-1 text-xs">{s}</li>)}
        </ul>
        <p className="mt-4 text-sm text-muted-foreground">Most serious problems, like open database tables and fake payments, only show up in the code. Connect your repo for the full report, with a fix for each problem. Your first full report is free.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={onFull}>Get the full report free <ArrowRight aria-hidden /></Button>
          <Button variant="ghost" onClick={onAgain}>Check another site</Button>
        </div>
      </div>
    </Card>
  );
}
