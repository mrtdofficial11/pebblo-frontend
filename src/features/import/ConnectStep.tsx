import { useMemo, useRef, useState, type DragEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileArchive, Lock, Search, ShieldCheck, Unlock, UploadCloud, X } from "lucide-react";
import { Github } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Field, Input, Skeleton } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/overlays";
import { ErrorState } from "@/components/app/states";
import { importService } from "@/services";
import { timeAgo } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { ImportInput, ImportSource } from "@/types";
import { useStrings } from "@/i18n";
import { toast } from "@/lib/toast";
import { ApiError } from "@/lib/api-client";
import { connectGithub } from "@/services/http/github";

const MAX_BYTES = 100 * 1024 * 1024;
export const REPO_RE = /^(https?:\/\/)?github\.com\/[\w.-]+\/[\w.-]+\/?$/i;
/** GitLab allows nested groups: gitlab.com/group/subgroup/project. */
export const GITLAB_RE = /^(https?:\/\/)?gitlab\.com\/[\w.-]+(\/[\w.-]+)+\/?$/i;
export const repoPattern = (source: ImportSource) => (source === "gitlab" ? GITLAB_RE : REPO_RE);

function RepoPicker({ open, onOpenChange, onPick }: { open: boolean; onOpenChange: (o: boolean) => void; onPick: (url: string) => void }) {
  const tr = useStrings().importer.connectStep;
  const repos = useQuery({ queryKey: ["import-repos"], queryFn: importService.listRepos, enabled: open, retry: false });
  const [connecting, setConnecting] = useState(false);
  const [q, setQ] = useState("");
  const list = useMemo(() => (repos.data ?? []).filter((r) => r.fullName.toLowerCase().includes(q.toLowerCase())), [repos.data, q]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{tr.pickerTitle}</DialogTitle>
        <DialogDescription className="mt-1">{tr.pickerBody}</DialogDescription>
        <div className="relative mt-4">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <label htmlFor="repo-search" className="sr-only">{tr.search}</label>
          <Input id="repo-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr.search} className="pl-9" />
        </div>
        <ul className="mt-3 max-h-72 space-y-1 overflow-y-auto">
          {repos.isPending ? (
            [0, 1, 2].map((i) => <Skeleton key={i} className="h-12" />)
          ) : repos.error instanceof ApiError && repos.error.code === "github_not_connected" ? (
            <li className="space-y-3 py-4 text-center">
              <p className="text-sm text-muted-foreground">{tr.connectPrompt}</p>
              <Button
                disabled={connecting}
                onClick={() => {
                  setConnecting(true);
                  connectGithub("/app/import").catch((e) => {
                    setConnecting(false);
                    toast.error(e instanceof Error ? e.message : String(e));
                  });
                }}
              >
                <Github /> {connecting ? tr.connecting : tr.connectGithub}
              </Button>
            </li>
          ) : repos.isError ? (
            <ErrorState onRetry={() => repos.refetch()} className="py-6" />
          ) : list.length === 0 ? (
            <li className="py-6 text-center text-sm text-muted-foreground">{tr.noRepos}</li>
          ) : (
            list.map((r) => (
              <li key={r.fullName}>
                <button type="button" onClick={() => (onPick(`github.com/${r.fullName}`), onOpenChange(false))} className="flex w-full items-center justify-between gap-3 rounded-input border p-3 text-left hover:border-primary/60">
                  <span className="min-w-0">
                    <span className="block truncate font-mono text-sm">{r.fullName}</span>
                    <span className="text-xs text-muted-foreground">{tr.updated(timeAgo(r.updatedAt))}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 rounded-pill bg-muted px-2 py-0.5 text-xs">
                    {r.private ? <Lock className="size-3" aria-hidden /> : <Unlock className="size-3" aria-hidden />}
                    {r.private ? tr.private : tr.public}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

const toolSteps: Partial<Record<ImportSource, string>> = {
  lovable: "Lovable",
  bolt: "Bolt",
  replit: "Replit",
  v0: "v0",
  cursor: "",
};

export function ConnectStep({ source, value, onChange }: { source: ImportSource; value: ImportInput; onChange: (v: ImportInput) => void }) {
  const tr = useStrings().importer.connectStep;
  // Opens by itself when coming back from GitHub sign-in.
  const [picker, setPicker] = useState(() => source === "github" && new URLSearchParams(window.location.search).get("github") === "connected");
  const [drag, setDrag] = useState(false);
  const [fileError, setFileError] = useState<string>();
  const [file, setFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const gitlab = source === "gitlab";
  const urlError = value.repoUrl && !repoPattern(source).test(value.repoUrl.trim()) ? tr.badLink(gitlab) : undefined;

  const pickFile = (f?: File) => {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".zip")) return setFileError(tr.notZip);
    if (f.size > MAX_BYTES) return setFileError(tr.zipTooBig);
    setFileError(undefined);
    setFile(f);
    onChange({ ...value, fileName: f.name, file: f });
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    pickFile(e.dataTransfer.files[0]);
  };

  return (
    <div className="space-y-6">
      {source === "zip" ? (
        file ? (
          <div className="flex items-center gap-3 rounded-card border p-4">
            <FileArchive className="size-8 text-primary" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{file.name}</p>
              <p className="text-sm text-muted-foreground">{(file.size / 1024 / 1024).toFixed(1)} MB</p>
            </div>
            <Button variant="ghost" size="icon" aria-label={tr.removeFile} onClick={() => (setFile(null), onChange({ ...value, fileName: undefined, file: undefined }))}>
              <X aria-hidden />
            </Button>
          </div>
        ) : (
          <div
            onDragOver={(e) => (e.preventDefault(), setDrag(true))}
            onDragLeave={() => setDrag(false)}
            onDrop={onDrop}
            className={cn("flex flex-col items-center rounded-card border-2 border-dashed p-10 text-center transition-colors", drag ? "border-primary bg-primary/5" : "border-border")}
          >
            <UploadCloud className="size-10 text-primary" aria-hidden />
            <p className="mt-3 font-medium">{tr.drag}</p>
            <p className="text-sm text-muted-foreground">{tr.dragHint}</p>
            <input ref={fileRef} type="file" accept=".zip,application/zip" hidden onChange={(e) => pickFile(e.target.files?.[0])} />
            <Button variant="secondary" className="mt-4" onClick={() => fileRef.current?.click()}>{tr.choose}</Button>
            {fileError && <p role="alert" className="mt-3 text-sm text-severity-critical">{fileError}</p>}
          </div>
        )
      ) : (
        <>
          {toolSteps[source] && (
            <div className="rounded-card border bg-surface p-4">
              <p className="font-semibold">{tr.howTo(toolSteps[source] || tr.yourEditor)}</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
                {tr.howSteps.map((s) => <li key={s}>{s}</li>)}
              </ol>
              <p className="mt-2 text-xs text-muted-foreground">{tr.verified}</p>
            </div>
          )}
          <Field id="repo-url" label={tr.repoLink} error={urlError} hint={tr.example(gitlab)}>
            <Input
              id="repo-url"
              value={value.repoUrl ?? ""}
              onChange={(e) => onChange({ ...value, repoUrl: e.target.value })}
              placeholder={gitlab ? "gitlab.com/yourteam/my-app" : "github.com/yourname/my-app"}
              aria-invalid={!!urlError}
              aria-describedby={urlError ? "repo-url-error" : undefined}
            />
          </Field>
          {gitlab ? (
            <p className="text-sm text-muted-foreground">{tr.gitlabNote}</p>
          ) : (
            <>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <span className="h-px flex-1 bg-border" /> {tr.or} <span className="h-px flex-1 bg-border" />
              </div>
              <Button variant="secondary" onClick={() => setPicker(true)}>
                <Github /> {tr.connectGithub}
              </Button>
              <RepoPicker open={picker} onOpenChange={setPicker} onPick={(url) => onChange({ ...value, repoUrl: url })} />
            </>
          )}
        </>
      )}
      <p className="flex gap-2 rounded-card border border-severity-pass/30 bg-severity-pass/5 p-4 text-sm">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-severity-pass" aria-hidden />
        {useStrings().importer.sources.readOnly}
      </p>
    </div>
  );
}
