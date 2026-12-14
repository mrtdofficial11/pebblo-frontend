import { useState } from "react";
import { CheckCircle2, ChevronDown, Copy, EyeOff, RotateCcw, Sparkles } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/overlays";
import { SeverityPill } from "@/components/marketing/SeverityPill";
import { cn } from "@/lib/utils";
import type { Finding } from "@/types";
import { getStrings, useStrings } from "@/i18n";

export const categoryName = (c: Finding["category"]) => getStrings().checks.categories[c];

export function IgnoreDialog({ finding, onClose, onConfirm }: { finding: Finding | null; onClose: () => void; onConfirm: (reason: string) => void }) {
  const tr = useStrings().checks.ignore;
  const [reason, setReason] = useState("");
  const valid = reason.trim().length >= 5;
  return (
    <Dialog open={!!finding} onOpenChange={(o) => !o && (onClose(), setReason(""))}>
      <DialogContent>
        <DialogTitle>{tr.title}</DialogTitle>
        <DialogDescription className="mt-2">
          {tr.body(finding?.title ?? "")}
        </DialogDescription>
        <form
          className="mt-4 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) (onConfirm(reason.trim()), setReason(""));
          }}
        >
          <Field id="ignore-reason" label={tr.why} hint={tr.hint}>
            <Textarea id="ignore-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} autoFocus />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>{tr.cancel}</Button>
            <Button type="submit" disabled={!valid}>{tr.submit}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function FindingCard({
  finding,
  onFix,
  onIgnore,
  onReopen,
}: {
  finding: Finding;
  onFix: () => void;
  onIgnore: () => void;
  onReopen: () => void;
}) {
  const tr = useStrings().checks.card;
  const [open, setOpen] = useState(false);
  const isOpen = finding.status === "open";
  const location = finding.file ? `${finding.file}${finding.line ? `:${finding.line}` : ""}` : undefined;
  const copy = (text: string, label: string) => navigator.clipboard?.writeText(text).then(() => toast.success(tr.copied(label)));
  const details = `${finding.title}\n${tr.severityLine}: ${finding.severity}\n${location ? `${tr.fileLine}: ${location}\n` : ""}\n${tr.wrong}: ${finding.explanation}\n${tr.why}: ${finding.why}\n${tr.how}: ${finding.howToFix}`;

  return (
    <li className={cn("rounded-card border bg-background transition-all duration-300", !isOpen && "opacity-80")}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <SeverityPill severity={finding.severity} />
            <span className="rounded-pill bg-muted px-2 py-0.5 text-xs">{categoryName(finding.category)}</span>
            {finding.status === "fixed" && (
              <span className="inline-flex items-center gap-1 rounded-pill bg-severity-pass/10 px-2 py-0.5 text-xs font-semibold text-severity-pass animate-in zoom-in-90">
                <CheckCircle2 className="size-3" aria-hidden /> {tr.fixed}
              </span>
            )}
            {finding.status === "ignored" && (
              <span className="inline-flex items-center gap-1 rounded-pill bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                <EyeOff className="size-3" aria-hidden /> {tr.ignored}
              </span>
            )}
          </div>
          <p className={cn("font-semibold", !isOpen && "line-through decoration-muted-foreground/60")}>{finding.title}</p>
          {location && <p className="truncate font-mono text-xs text-muted-foreground">{location}</p>}
        </div>
        <ChevronDown className={cn("mt-1 size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className="space-y-4 border-t p-4 text-sm animate-in fade-in-0">
          {location && (
            <p className="flex items-center gap-2">
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{location}</code>
              <button type="button" onClick={() => copy(location, tr.filePath)} className="text-muted-foreground hover:text-foreground" aria-label={tr.copyPath}>
                <Copy className="size-3.5" aria-hidden />
              </button>
            </p>
          )}
          <dl className="grid gap-4 md:grid-cols-3">
            <div><dt className="font-semibold">{tr.wrong}</dt><dd className="mt-1 text-muted-foreground">{finding.explanation}</dd></div>
            <div><dt className="font-semibold">{tr.why}</dt><dd className="mt-1 text-muted-foreground">{finding.why}</dd></div>
            <div><dt className="font-semibold">{tr.how}</dt><dd className="mt-1 text-muted-foreground">{finding.howToFix}</dd></div>
          </dl>
          {finding.snippet && (
            <pre className="overflow-x-auto rounded-input bg-slate-950 py-2 font-mono text-xs text-slate-100">
              {finding.snippet.split("\n").map((l, i) => (
                <div key={i} className={cn("grid grid-cols-[3rem_1fr] px-2", i === 0 && "bg-amber-400/15")}>
                  <span className="select-none pr-3 text-right text-slate-500">{(finding.line ?? 1) + i}</span>
                  <code className="whitespace-pre">{l}</code>
                </div>
              ))}
            </pre>
          )}
          {finding.ignoreReason && <p className="rounded-input bg-muted p-3 text-xs"><strong>{tr.ignoredBecause}</strong> {finding.ignoreReason}</p>}
          <div className="flex flex-wrap gap-2">
            {isOpen ? (
              <>
                <Button size="sm" onClick={onFix}><Sparkles aria-hidden /> {tr.fix}</Button>
                <Button size="sm" variant="secondary" onClick={onIgnore}><EyeOff aria-hidden /> {tr.ignore}</Button>
              </>
            ) : (
              <Button size="sm" variant="secondary" onClick={onReopen}><RotateCcw aria-hidden /> {tr.reopen}</Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => copy(details, tr.details)}><Copy aria-hidden /> {tr.copyDetails}</Button>
          </div>
        </div>
      )}
    </li>
  );
}
