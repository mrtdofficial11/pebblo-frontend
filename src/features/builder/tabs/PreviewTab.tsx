import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useProjectAssets } from "../code/UploadsPanel";
import { withUploads } from "@/services";
import { AlertOctagon, Loader2, Minus, MousePointerClick, Palette, Plus, Sparkles, Trash2, Type } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { useBuilder } from "../store";
import { useStrings } from "@/i18n";
import { PREVIEW_SANDBOX, readMessage, withBridge, type EditOp, type ToPreview } from "../preview-bridge";

const widths = { desktop: "100%", tablet: "768px", mobile: "390px" } as const;
const swatches = ["#111827", "#7c3aed", "#0d9488", "#e11d48", "#2563eb", "#ea580c"];

export function PreviewTab() {
  const tr = useStrings().builderTabs.preview;
  const { s, project, device, visualEdit, previewStatus, previewError, previewKey, set, commit, ask, log } = useBuilder();
  const { data: uploads } = useProjectAssets(project?.id);
  const html = useMemo(() => (s && uploads?.length ? withUploads(s.html, uploads) : s?.html ?? ""), [s, uploads]);
  const page = useMemo(() => withBridge(html), [html]);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [selected, setSelected] = useState<{ tag: string; label: string; text: string; top: number; left: number } | null>(null);
  const [editingText, setEditingText] = useState<string | null>(null);
  /** The edit waiting for the preview's new HTML; any other "html" message is ignored. */
  const pending = useRef<{ nonce: string; summary: string } | null>(null);
  const logged = useRef(0);

  const post = useCallback((m: ToPreview) => frameRef.current?.contentWindow?.postMessage(m, "*"), []);

  // Messages from the preview, which runs in its own sandbox (see preview-bridge.ts).
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!frameRef.current || e.source !== frameRef.current.contentWindow) return;
      const m = readMessage(e.data);
      if (!m) return;
      if (m.type === "ready") {
        logged.current = 0;
        post({ sr: 1, type: "visual", on: useBuilder.getState().visualEdit });
      } else if (m.type === "log") {
        // A page stuck in a loop could flood the console; keep the first 50 per load.
        if (logged.current++ < 50) log(m.level, m.message, "preview");
      } else if (m.type === "select") {
        if (!useBuilder.getState().visualEdit) return;
        const width = frameRef.current.clientWidth;
        setEditingText(null);
        setSelected({ tag: m.tag, label: m.label, text: m.text, top: Math.max(4, m.top - 48), left: Math.max(4, Math.min(m.left, width - 300)) });
      } else if (m.type === "deselect") {
        setSelected(null);
      } else if (m.type === "html") {
        const want = pending.current;
        const cur = useBuilder.getState().s;
        if (!want || want.nonce !== m.nonce || !cur) return;
        pending.current = null;
        commit({ files: cur.files, html: m.html }, "visual", want.summary);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [commit, log, post]);

  // Turn visual edit on or off inside the preview.
  useEffect(() => {
    post({ sr: 1, type: "visual", on: visualEdit });
    if (!visualEdit) setSelected(null);
  }, [visualEdit, post, previewKey]);

  const edit = (op: EditOp, summary: string) => {
    const nonce = Math.random().toString(36).slice(2);
    pending.current = { nonce, summary };
    setSelected(null);
    setEditingText(null);
    post({ sr: 1, type: "edit", nonce, ...op });
  };

  if (!s) return null;
  const tool = "flex size-8 items-center justify-center rounded-[6px] hover:bg-muted";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" role="switch" checked={visualEdit} onChange={(e) => set({ visualEdit: e.target.checked })} className="peer sr-only" />
          <span className="relative h-5 w-9 rounded-pill bg-muted transition-colors peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring" aria-hidden>
            <span className={cn("absolute top-0.5 size-4 rounded-full bg-white shadow transition-all", visualEdit ? "left-[18px]" : "left-0.5")} />
          </span>
          <MousePointerClick className="size-4 text-muted-foreground" aria-hidden /> {tr.visualEdit}
        </label>
        {visualEdit && <span className="text-xs text-muted-foreground">{tr.clickAny}</span>}
      </div>
      <div className="relative min-h-0 flex-1 overflow-auto bg-muted/60 p-3">
        <div className="relative mx-auto h-full overflow-hidden rounded-card border bg-white shadow-soft transition-[width] duration-300 ease-out" style={{ width: widths[device], maxWidth: "100%" }}>
          <iframe
            key={previewKey}
            ref={frameRef}
            title={tr.frame}
            srcDoc={page}
            sandbox={PREVIEW_SANDBOX}
            className={cn("h-full w-full transition-opacity duration-300", previewStatus === "building" ? "opacity-0" : "opacity-100")}
          />
          {previewStatus === "building" && (
            <div className="absolute inset-0 space-y-4 bg-white p-6" aria-live="polite">
              <p className="flex items-center gap-2 text-sm font-medium text-slate-600">
                <Loader2 className="size-4 animate-spin" aria-hidden /> {tr.building}
              </p>
              <Skeleton className="h-8 w-1/2 bg-slate-200" />
              <Skeleton className="h-4 w-3/4 bg-slate-200" />
              <div className="grid grid-cols-3 gap-3">
                <Skeleton className="h-24 bg-slate-200" />
                <Skeleton className="h-24 bg-slate-200" />
                <Skeleton className="h-24 bg-slate-200" />
              </div>
            </div>
          )}
          {previewStatus === "error" && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/95 p-6" role="alert">
              <div className="max-w-sm text-center text-slate-800">
                <AlertOctagon className="mx-auto size-8 text-red-600" aria-hidden />
                <p className="mt-3 font-semibold">{tr.crashed}</p>
                <p className="mt-1 break-words font-mono text-xs text-slate-500">{previewError}</p>
                <div className="mt-4 flex justify-center gap-2">
                  <Button size="sm" onClick={() => ask(tr.fixPrompt(previewError ?? ""), true)}>
                    {tr.fix}
                  </Button>
                  <Button size="sm" variant="secondary" className="bg-white text-slate-800" onClick={() => set({ tab: "console" })}>
                    {tr.logs}
                  </Button>
                </div>
              </div>
            </div>
          )}
          {selected && (
            <div className="absolute z-10 flex items-center gap-0.5 rounded-card border bg-background p-1 text-foreground shadow-soft" style={{ top: selected.top, left: selected.left }} role="toolbar" aria-label={tr.toolbar}>
              {editingText !== null ? (
                <form
                  className="flex items-center gap-1"
                  onSubmit={(e) => {
                    e.preventDefault();
                    edit({ op: "text", value: editingText }, tr.changedText);
                  }}
                >
                  <label htmlFor="ve-text" className="sr-only">{tr.elementText}</label>
                  <input id="ve-text" autoFocus value={editingText} onChange={(e) => setEditingText(e.target.value)} className="h-8 w-48 rounded-[6px] border bg-background px-2 text-sm" />
                  <Button size="sm" type="submit" className="h-8">{tr.save}</Button>
                </form>
              ) : (
                <>
                  <button
                    type="button"
                    className="flex h-8 items-center gap-1 rounded-[6px] bg-primary px-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                    onClick={() => {
                      // Hand the selected element to the chat, so a bigger change can be described in words.
                      ask(tr.changePrompt(selected.tag, selected.label));
                      setSelected(null);
                      post({ sr: 1, type: "deselect" });
                    }}
                  >
                    <Sparkles className="size-3.5" aria-hidden /> {tr.askAi}
                  </button>
                  <button type="button" className={tool} aria-label={tr.editText} onClick={() => setEditingText(selected.text)}>
                    <Type className="size-4" aria-hidden />
                  </button>
                  <span className="mx-1 flex items-center gap-1" aria-label={tr.colour} role="group">
                    <Palette className="size-3.5 text-muted-foreground" aria-hidden />
                    {swatches.map((c) => (
                      <button key={c} type="button" aria-label={tr.colourOf(c)} onClick={() => edit({ op: "color", value: c }, tr.changedColour)} className="size-5 rounded-full border" style={{ background: c }} />
                    ))}
                  </span>
                  <button type="button" className={tool} aria-label={tr.smaller} onClick={() => edit({ op: "size", value: -2 }, tr.smaller)}>
                    <Minus className="size-4" aria-hidden />
                  </button>
                  <button type="button" className={tool} aria-label={tr.larger} onClick={() => edit({ op: "size", value: 2 }, tr.larger)}>
                    <Plus className="size-4" aria-hidden />
                  </button>
                  <button type="button" className={cn(tool, "text-severity-critical")} aria-label={tr.deleteEl} onClick={() => edit({ op: "delete" }, tr.deleted)}>
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
