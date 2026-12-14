import { lazy, Suspense, useState, type FormEvent } from "react";
import { ChevronRight, FilePlus2, FolderPlus, Info, Save, X } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Field, Input, Skeleton } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/overlays";
import { Tooltip } from "@/components/ui/menus";
import { languageOf } from "@/mocks/builder/files";
import { cn } from "@/lib/utils";
import { useBuilder } from "../store";
import { SameFileNotice } from "../presence";
import { FileTree, fileIcon, type TreeAction } from "../code/FileTree";
import { UploadsPanel } from "../code/UploadsPanel";
import { useStrings } from "@/i18n";

const Editor = lazy(() => import("../code/Editor"));

type Pending = { action: TreeAction; path: string; isDir: boolean } | null;

function FileActionDialog({ pending, onClose, onDone }: { pending: Pending; onClose: () => void; onDone: (value: string) => void }) {
  const tr = useStrings().builderTabs.code;
  const [value, setValue] = useState("");
  const isDelete = pending?.action === "delete";
  const title = tr.titles[pending?.action ?? "new-file"];
  const base = pending && pending.action !== "rename" && pending.action !== "delete" ? (pending.path ? `${pending.path}/` : "") : "";
  const invalid = !isDelete && !/^[\w.\-/]+$/.test(value.trim());

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (isDelete) return onDone("");
    if (!invalid) onDone(`${base}${value.trim()}`);
  };

  return (
    <Dialog open={!!pending} onOpenChange={(o) => !o && onClose()}>
      <DialogContent onOpenAutoFocus={() => setValue(pending?.action === "rename" ? pending.path : "")}>
        <DialogTitle>{isDelete ? tr.deleteTitle(pending?.path ?? "") : title}</DialogTitle>
        {isDelete && (
          <DialogDescription className="mt-2">
            {pending?.isDir ? tr.folderGone : tr.fileGone}{tr.restore}
          </DialogDescription>
        )}
        <form onSubmit={submit} className="mt-4 space-y-4">
          {!isDelete && (
            <Field id="file-action" label={base ? tr.nameInside(base) : tr.path} error={value && invalid ? tr.invalid : undefined}>
              <Input id="file-action" value={value} onChange={(e) => setValue(e.target.value)} autoFocus placeholder={pending?.action === "new-folder" ? "components" : "NewFile.tsx"} />
            </Field>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>{tr.cancel}</Button>
            <Button type="submit" disabled={!isDelete && invalid} className={cn(isDelete && "bg-severity-critical hover:bg-severity-critical/90")}>
              {isDelete ? tr.delete : title}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CodeTab() {
  const tr = useStrings().builderTabs.code;
  const { s, project, openTabs, activeFile, drafts, prevContents, showAiChanges, set, openFile, closeFile, saveFile, commit } = useBuilder();
  const [folders, setFolders] = useState<string[]>([]);
  const [pending, setPending] = useState<Pending>(null);
  if (!s) return null;

  const file = s.files.find((f) => f.path === activeFile);
  const changed = new Set(s.files.filter((f) => f.changedByAi).map((f) => f.path));
  const value = file ? (drafts[file.path] ?? file.content) : "";
  const canDiff = !!file && file.path in prevContents;

  const runAction = (target: string) => {
    if (!pending) return;
    const { action, path, isDir } = pending;
    setPending(null);
    let files = s.files;
    if (action === "new-folder") return setFolders((f) => [...f, target]);
    if (action === "new-file") {
      if (files.some((f) => f.path === target)) return toast.error(tr.exists);
      files = [...files, { path: target, content: "", language: languageOf(target) }];
      commit({ files, html: s.html }, "manual", tr.created(target));
      return openFile(target);
    }
    if (action === "rename") {
      const swap = (p: string) => (isDir ? (p.startsWith(`${path}/`) ? `${target}${p.slice(path.length)}` : p) : p === path ? target : p);
      files = files.map((f) => ({ ...f, path: swap(f.path), language: languageOf(swap(f.path)) }));
      set({ openTabs: openTabs.map(swap), activeFile: activeFile && swap(activeFile) });
      setFolders((fs) => fs.map(swap));
      return commit({ files, html: s.html }, "manual", tr.renamed(path, target));
    }
    const gone = (p: string) => (isDir ? p.startsWith(`${path}/`) : p === path);
    files = files.filter((f) => !gone(f.path));
    openTabs.filter(gone).forEach(closeFile);
    setFolders((fs) => fs.filter((f) => f !== path && !f.startsWith(`${path}/`)));
    commit({ files, html: s.html }, "manual", tr.deleted(path));
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <p className="flex items-center gap-2 border-b bg-severity-low/5 px-3 py-1.5 text-xs text-muted-foreground">
        <Info className="size-3.5 shrink-0 text-severity-low" aria-hidden />
        {tr.direct}
      </p>
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-56 shrink-0 flex-col border-r bg-surface sm:flex">
          <div className="flex items-center justify-between px-3 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {tr.files}
            <span className="flex">
              <Tooltip content={tr.titles["new-file"]}>
                <button type="button" className="flex size-7 items-center justify-center rounded-[6px] hover:bg-muted" aria-label={tr.titles["new-file"]} onClick={() => setPending({ action: "new-file", path: "", isDir: true })}>
                  <FilePlus2 className="size-3.5" aria-hidden />
                </button>
              </Tooltip>
              <Tooltip content={tr.titles["new-folder"]}>
                <button type="button" className="flex size-7 items-center justify-center rounded-[6px] hover:bg-muted" aria-label={tr.titles["new-folder"]} onClick={() => setPending({ action: "new-folder", path: "", isDir: true })}>
                  <FolderPlus className="size-3.5" aria-hidden />
                </button>
              </Tooltip>
            </span>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <FileTree files={s.files} folders={folders} active={activeFile} changed={changed} onOpen={openFile} onAction={(action, path, isDir) => setPending({ action, path, isDir })} />
          </div>
          {project && <UploadsPanel projectId={project.id} canEdit />}
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center border-b" role="tablist" aria-label={tr.openFiles}>
            <div className="flex min-w-0 flex-1 overflow-x-auto">
              {openTabs.map((p) => {
                const Icon = fileIcon(p);
                const dirty = p in drafts;
                return (
                  <div key={p} role="tab" aria-selected={p === activeFile} className={cn("group flex h-9 shrink-0 items-center gap-1.5 border-r pl-3 pr-1 text-xs", p === activeFile ? "bg-background text-foreground" : "bg-surface text-muted-foreground")}>
                    <button type="button" className="flex items-center gap-1.5" onClick={() => set({ activeFile: p })}>
                      <Icon className="size-3.5" aria-hidden /> {p.split("/").pop()}
                    </button>
                    <button type="button" onClick={() => closeFile(p)} className="relative flex size-5 items-center justify-center rounded-[4px] hover:bg-muted" aria-label={tr.close(p, dirty)}>
                      {dirty && <span className="absolute size-2 rounded-full bg-foreground group-hover:hidden" aria-hidden />}
                      <X className={cn("size-3", dirty && "invisible group-hover:visible")} aria-hidden />
                    </button>
                  </div>
                );
              })}
            </div>
            <select aria-label={tr.openAFile} className="h-9 border-l bg-surface px-2 text-xs sm:hidden" value={activeFile ?? ""} onChange={(e) => openFile(e.target.value)}>
              {s.files.map((f) => (
                <option key={f.path} value={f.path}>{f.path}</option>
              ))}
            </select>
          </div>
          {file ? (
            <>
              <div className="flex flex-wrap items-center gap-2 border-b px-3 py-1.5 text-xs text-muted-foreground">
                <nav aria-label={tr.breadcrumb} className="flex min-w-0 items-center gap-1 font-mono">
                  {file.path.split("/").map((part, i, arr) => (
                    <span key={i} className={cn("flex items-center gap-1", i === arr.length - 1 && "text-foreground")}>
                      {i > 0 && <ChevronRight className="size-3" aria-hidden />}
                      {part}
                    </span>
                  ))}
                </nav>
                <span className="rounded bg-muted px-1.5 py-0.5">{file.language}</span>
                <label className={cn("ml-auto flex items-center gap-1.5", !canDiff && "opacity-50")}>
                  <input type="checkbox" checked={showAiChanges && canDiff} disabled={!canDiff} onChange={(e) => set({ showAiChanges: e.target.checked })} />
                  {tr.showAi}
                </label>
                <Button size="sm" variant="secondary" className="h-7" disabled={!(file.path in drafts)} onClick={() => saveFile(file.path)}>
                  <Save aria-hidden /> {tr.save}
                </Button>
              </div>
              <SameFileNotice path={file.path} />
              <div className="min-h-0 flex-1">
                <Suspense fallback={<div className="space-y-2 p-4" aria-busy="true"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-4 w-2/3" /><Skeleton className="h-4 w-1/3" /></div>}>
                  <Editor
                    path={file.path}
                    language={file.language}
                    value={value}
                    original={showAiChanges && canDiff ? prevContents[file.path] : undefined}
                    onChange={(v) => set({ drafts: v === file.content ? omit(drafts, file.path) : { ...drafts, [file.path]: v } })}
                    onSave={() => saveFile(file.path)}
                  />
                </Suspense>
              </div>
            </>
          ) : (
            <p className="m-auto text-sm text-muted-foreground">{tr.pick}</p>
          )}
        </div>
      </div>
      <FileActionDialog pending={pending} onClose={() => setPending(null)} onDone={runAction} />
    </div>
  );
}

function omit(obj: Record<string, string>, key: string) {
  const next = { ...obj };
  delete next[key];
  return next;
}
