import { useMemo, useState } from "react";
import { Bot, GitCompare, MousePointerClick, PencilLine, RotateCcw } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/overlays";
import { DiffViewer } from "@/components/marketing/DiffViewer";
import { lineDiff, withContext } from "@/lib/line-diff";
import { timeAgo } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { VersionEntry } from "@/types";
import { useBuilder } from "../store";
import { useStrings } from "@/i18n";

const kindIcon = { ai: Bot, manual: PencilLine, visual: MousePointerClick, restore: RotateCcw };

function Compare({ a, b, onBack }: { a: VersionEntry; b: VersionEntry; onBack: () => void }) {
  const tr = useStrings().builderDialogs.history;
  const [older, newer] = a.createdAt < b.createdAt ? [a, b] : [b, a];
  const paths = useMemo(() => {
    const all = new Set([...older.snapshot.files.map((f) => f.path), ...newer.snapshot.files.map((f) => f.path), "preview.html"]);
    const content = (v: VersionEntry, p: string) => (p === "preview.html" ? v.snapshot.html : v.snapshot.files.find((f) => f.path === p)?.content ?? "");
    return [...all].map((p) => ({ path: p, before: content(older, p), after: content(newer, p) })).filter((x) => x.before !== x.after);
  }, [older, newer]);
  const [path, setPath] = useState(paths[0]?.path);
  const current = paths.find((p) => p.path === path) ?? paths[0];

  return (
    <div className="space-y-3">
      <Button variant="ghost" size="sm" onClick={onBack}>{tr.back}</Button>
      <p className="text-sm">
        {tr.comparing} <strong>{older.summary}</strong> {tr.with} <strong>{newer.summary}</strong>
      </p>
      {paths.length === 0 ? (
        <p className="text-sm text-muted-foreground">{tr.identical}</p>
      ) : (
        <>
          <Select aria-label={tr.changedFile} value={current.path} onChange={(e) => setPath(e.target.value)}>
            {paths.map((p) => (
              <option key={p.path}>{p.path}</option>
            ))}
          </Select>
          <DiffViewer lines={withContext(lineDiff(current.before, current.after))} fileName={current.path} className="max-h-[50vh] overflow-auto" />
        </>
      )}
    </div>
  );
}

export function VersionHistory({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const tr = useStrings().builderDialogs.history;
  const { s, restore, undoStep } = useBuilder();
  const [picked, setPicked] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  const [confirm, setConfirm] = useState<VersionEntry | null>(null);
  if (!s) return null;

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p.slice(-1), id]));
  const [a, b] = picked.map((id) => s.versions.find((v) => v.id === id)!);

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => (onOpenChange(o), !o && (setComparing(false), setPicked([])))}>
        <DialogContent side="right" className="w-full max-w-md">
          <DialogTitle>{tr.title}</DialogTitle>
          <DialogDescription className="mt-1">{tr.intro}</DialogDescription>
          <div className="mt-5">
            {comparing && a && b ? (
              <Compare a={a} b={b} onBack={() => setComparing(false)} />
            ) : (
              <>
                <Button size="sm" variant="secondary" disabled={picked.length !== 2} onClick={() => setComparing(true)} className="mb-4">
                  <GitCompare aria-hidden /> {tr.compare(picked.length)}
                </Button>
                <ol className="relative space-y-1 border-l pl-5">
                  {s.versions.map((v) => {
                    const Icon = kindIcon[v.kind];
                    const current = v.id === s.currentVersionId;
                    return (
                      <li key={v.id} className={cn("relative rounded-input p-2", current && "bg-primary/5")}>
                        <span className="absolute -left-[29px] top-3 flex size-6 items-center justify-center rounded-full border bg-background" aria-hidden>
                          <Icon className="size-3" />
                        </span>
                        <div className="flex items-start gap-2">
                          <input type="checkbox" className="mt-1" checked={picked.includes(v.id)} onChange={() => toggle(v.id)} aria-label={tr.select(v.summary)} />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium">
                              {v.summary} {current && <span className="ml-1 rounded-pill bg-primary/10 px-1.5 text-[11px] font-semibold text-primary">{tr.current}</span>}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {v.label} · {v.author} · {timeAgo(v.createdAt)}
                            </p>
                          </div>
                          {!current && (
                            <Button size="sm" variant="ghost" className="h-8" onClick={() => setConfirm(v)}>
                              {tr.restore}
                            </Button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogTitle>{tr.confirmTitle}</DialogTitle>
          <DialogDescription className="mt-2">
            {tr.confirmBody(confirm?.summary ?? "")}
          </DialogDescription>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirm(null)}>{tr.cancel}</Button>
            <Button
              onClick={() => {
                if (!confirm) return;
                restore(confirm.id);
                setConfirm(null);
                onOpenChange(false);
                toast.success(tr.restored, { action: { label: tr.undo, onClick: undoStep } });
              }}
            >
              {tr.restoreVersion}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
