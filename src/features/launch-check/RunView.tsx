import { CheckCircle2, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/primitives";
import { scanCategoryLabels } from "@/services";
import { cn } from "@/lib/utils";
import { useScanRunner } from "./scan-runner";
import { useStrings } from "@/i18n";

/** Full-width progress while a scan runs. Leaving the page does not stop it. */
export function RunView({ scanId, projectName }: { scanId: string; projectName: string }) {
  const tr = useStrings().checks.run;
  const progress = useScanRunner((s) => s.running[scanId]);
  const done = progress?.done ?? 0;
  const left = Math.max(1, (scanCategoryLabels.length - done) * 1);

  return (
    <Card className="mx-auto max-w-3xl p-6 sm:p-8">
      <h1 className="text-2xl font-bold">{tr.checking(projectName)}</h1>
      <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
        {progress ? tr.progress(progress.found, left) : tr.waiting}
      </p>
      <div className="mt-4 h-2 overflow-hidden rounded-pill bg-muted" role="progressbar" aria-label={tr.progressLabel} aria-valuemin={0} aria-valuemax={scanCategoryLabels.length} aria-valuenow={done}>
        <div className="h-full rounded-pill bg-primary transition-all duration-500" style={{ width: `${(done / scanCategoryLabels.length) * 100}%` }} />
      </div>
      <ul className="mt-6 grid gap-2 sm:grid-cols-2">
        {scanCategoryLabels.map((c, i) => {
          const state = i < done ? "done" : i === done && progress ? "running" : "queued";
          return (
            <li key={c} className="flex items-center gap-3 rounded-input border p-3 text-sm">
              {state === "done" ? <CheckCircle2 className="size-4 text-severity-pass" aria-hidden /> : state === "running" ? <Loader2 className="size-4 animate-spin text-primary" aria-hidden /> : <span className="size-4 rounded-full border" aria-hidden />}
              <span className={cn("flex-1", state === "queued" && "text-muted-foreground")}>{c}</span>
              <span className="text-xs text-muted-foreground">{tr.states[state]}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 text-sm text-muted-foreground">
        {tr.leave}{" "}
        <Link to="/app/checks" className="font-medium text-primary hover:underline">{tr.all}</Link>
      </p>
    </Card>
  );
}
