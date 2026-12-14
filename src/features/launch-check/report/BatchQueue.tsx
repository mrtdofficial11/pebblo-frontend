import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Loader2, Pause, Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fixService } from "@/services";
import type { Finding } from "@/types";
import { useStrings } from "@/i18n";

type ItemState = "queued" | "working" | "done" | "failed" | "cancelled";

/** Fix-all mode: works through the queue one finding at a time, with pause and cancel. */
export function BatchQueue({ findings, onFixed, onClose }: { findings: Finding[]; onFixed: (id: string, applied: boolean) => void; onClose: () => void }) {
  const [states, setStates] = useState<Record<string, ItemState>>(() => Object.fromEntries(findings.map((f) => [f.id, "queued"])));
  const [paused, setPaused] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const busy = useRef(false);
  const userCancelled = useRef(false);
  const abort = useRef<AbortController>(undefined);

  const set = (id: string, s: ItemState) => setStates((cur) => ({ ...cur, [id]: s }));
  const next = findings.find((f) => states[f.id] === "queued");
  const finished = !next && !Object.values(states).includes("working");

  useEffect(() => {
    if (paused || cancelled || !next || busy.current) return;
    busy.current = true;
    abort.current = new AbortController();
    set(next.id, "working");
    fixService
      .generateFix(next.id, () => undefined, abort.current.signal)
      .then(async (fix) => {
        if (fix.isImported) await fixService.openPullRequest(fix);
        else await fixService.applyFix(fix);
        set(next.id, "done");
        onFixed(next.id, !fix.isImported);
      })
      // An abort from unmounting (not the Cancel button) puts the item back in the queue.
      .catch((e) => set(next.id, e instanceof DOMException && e.name === "AbortError" ? (userCancelled.current ? "cancelled" : "queued") : "failed"))
      .finally(() => {
        busy.current = false;
      });
  }, [next, paused, cancelled, onFixed]);

  useEffect(
    () => () => {
      abort.current?.abort();
      busy.current = false;
    },
    [],
  );

  const cancel = () => {
    userCancelled.current = true;
    setCancelled(true);
    abort.current?.abort();
    setStates((cur) => Object.fromEntries(Object.entries(cur).map(([k, v]) => [k, v === "queued" || v === "working" ? "cancelled" : v])));
  };

  const icon = (s: ItemState) =>
    s === "done" ? <CheckCircle2 className="size-4 text-severity-pass" aria-hidden /> : s === "working" ? <Loader2 className="size-4 animate-spin text-primary" aria-hidden /> : s === "failed" ? <AlertTriangle className="size-4 text-severity-critical" aria-hidden /> : s === "cancelled" ? <X className="size-4 text-muted-foreground" aria-hidden /> : <Clock className="size-4 text-muted-foreground" aria-hidden />;

  const tr = useStrings().checks.batch;
  const label: Record<ItemState, string> = tr.states;

  return (
    <div className="space-y-4">
      <ul className="space-y-2" aria-live="polite">
        {findings.map((f) => (
          <li key={f.id} className="flex items-center gap-3 rounded-input border p-3 text-sm">
            {icon(states[f.id])}
            <span className="min-w-0 flex-1 truncate">{f.title}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{label[states[f.id]]}</span>
          </li>
        ))}
      </ul>
      {finished || cancelled ? (
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            {tr.summary(Object.values(states).filter((s) => s === "done").length, findings.length)}
          </p>
          <Button onClick={onClose}>{tr.done}</Button>
        </div>
      ) : (
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setPaused((p) => !p)}>
            {paused ? <><Play aria-hidden /> {tr.resume}</> : <><Pause aria-hidden /> {tr.pause}</>}
          </Button>
          <Button variant="ghost" onClick={cancel}>{tr.cancelRest}</Button>
          {paused && <span className="self-center text-xs text-muted-foreground">{tr.paused}</span>}
        </div>
      )}
    </div>
  );
}
