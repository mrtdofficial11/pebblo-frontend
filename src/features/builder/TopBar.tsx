import { isEnabled } from "@/config/flags";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  History,
  Laptop,
  Lightbulb,
  Loader2,
  MoreVertical,
  Redo2,
  RefreshCw,
  Rocket,
  ScrollText,
  Smartphone,
  Tablet,
  Undo2,
} from "lucide-react";
import { Github } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/menus";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/menus";
import { StatusChip } from "@/components/app/badges";
import { useRenameProject } from "@/features/app/queries";
import { cn } from "@/lib/utils";
import type { Device } from "@/types";
import { useBuilder } from "./store";
import { SharePopover } from "./dialogs/SharePopover";
import { PresenceAvatars } from "./presence";
import { useStrings } from "@/i18n";

export type BuilderDialog = "history" | "publish" | "github" | null;

const devices: { id: Device; icon: typeof Laptop }[] = [
  { id: "desktop", icon: Laptop },
  { id: "tablet", icon: Tablet },
  { id: "mobile", icon: Smartphone },
];

function ProjectName() {
  const tr = useStrings().builder.top;
  const project = useBuilder((s) => s.project)!;
  const setProject = useBuilder((s) => s.setProject);
  const rename = useRenameProject();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(project.name);
  useEffect(() => setName(project.name), [project.name]);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    setEditing(false);
    const next = name.trim();
    if (!next || next === project.name) return setName(project.name);
    setProject({ ...project, name: next });
    rename.mutate({ id: project.id, name: next });
  };

  return editing ? (
    <form onSubmit={submit}>
      <label htmlFor="project-name" className="sr-only">
        {tr.projectName}
      </label>
      <input
        id="project-name"
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={() => submit()}
        onKeyDown={(e) => e.key === "Escape" && (setName(project.name), setEditing(false))}
        className="h-9 w-44 rounded-input border bg-background px-2 text-sm font-semibold"
      />
    </form>
  ) : (
    <button type="button" onClick={() => setEditing(true)} className="max-w-[180px] truncate rounded-input px-2 py-1 text-sm font-semibold hover:bg-muted" title={tr.rename}>
      {project.name}
    </button>
  );
}

export function AddressBar() {
  const tr = useStrings().builder.top;
  const { project, device, set, previewKey } = useBuilder();
  // Drafts have no address of their own: the preview only lives in this page until the app is published.
  const url = project?.liveUrl ?? null;
  return (
    <div className="flex items-center gap-1">
      <div className="flex rounded-input border p-0.5" role="radiogroup" aria-label={tr.previewDevice}>
        {devices.map(({ id, icon: Icon }) => { const label = tr.devices[id]; return (
          <Tooltip key={id} content={label}>
            <button
              type="button"
              role="radio"
              aria-checked={device === id}
              aria-label={label}
              onClick={() => set({ device: id })}
              className={cn("flex size-8 items-center justify-center rounded-[6px]", device === id ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}
            >
              <Icon className="size-4" aria-hidden />
            </button>
          </Tooltip>
        ); })}
      </div>
      <div className="hidden h-9 min-w-0 items-center gap-1 rounded-input border bg-surface pl-3 pr-1 text-xs text-muted-foreground lg:flex lg:w-64 xl:w-80">
        <span className={cn("flex-1 truncate", url && "font-mono")}>{url ? url.replace(/^https?:\/\//, "") : tr.notPublished}</span>
        <Tooltip content={tr.refresh}>
          <button type="button" onClick={() => set({ previewKey: previewKey + 1 })} className="flex size-7 items-center justify-center rounded-[6px] hover:bg-muted" aria-label={tr.refresh}>
            <RefreshCw className="size-3.5" aria-hidden />
          </button>
        </Tooltip>
        {url && (
          <Tooltip content={tr.openTab}>
            <a href={url} target="_blank" rel="noreferrer" className="flex size-7 items-center justify-center rounded-[6px] hover:bg-muted" aria-label={tr.openPreview}>
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
          </Tooltip>
        )}
      </div>
    </div>
  );
}

function SaveIndicator() {
  const tr = useStrings().builder.top;
  const status = useBuilder((s) => s.saveStatus);
  return (
    <span className="hidden items-center gap-1 text-xs text-muted-foreground xl:flex" aria-live="polite">
      {status === "saving" ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Check className="size-3.5" aria-hidden />}
      {status === "saving" ? tr.saving : tr.saved}
    </span>
  );
}

export function BuilderTopBar({ onOpen }: { onOpen: (d: BuilderDialog) => void }) {
  const tr = useStrings().builder.top;
  const { project, undo, redo, undoStep, redoStep, s, set } = useBuilder();
  if (!project || !s) return null;
  const iconBtn = "flex size-9 items-center justify-center rounded-input text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40 disabled:hover:bg-transparent";

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-background px-2 sm:px-3">
      <Tooltip content={tr.back}>
        <Link to="/app/projects" className={iconBtn} aria-label={tr.back}>
          <ArrowLeft className="size-4" aria-hidden />
        </Link>
      </Tooltip>
      <ProjectName />
      <span className="hidden sm:inline-flex">
        <StatusChip status={project.status} />
      </span>
      {project.status === "live" && project.liveUrl && (
        <a href={project.liveUrl} target="_blank" rel="noreferrer" className="hidden text-xs font-medium text-severity-pass hover:underline xl:inline">
          {tr.viewLive}
        </a>
      )}
      <div className="mx-auto hidden md:block">
        <AddressBar />
      </div>
      <div className="ml-auto flex items-center gap-1 md:ml-0">
        <SaveIndicator />
        <div className="hidden items-center gap-1 md:flex">
          <Tooltip content={tr.undo}>
            <button type="button" className={iconBtn} onClick={undoStep} disabled={!undo.length} aria-label={tr.undo}>
              <Undo2 className="size-4" aria-hidden />
            </button>
          </Tooltip>
          <Tooltip content={tr.redo}>
            <button type="button" className={iconBtn} onClick={redoStep} disabled={!redo.length} aria-label={tr.redo}>
              <Redo2 className="size-4" aria-hidden />
            </button>
          </Tooltip>
          <Tooltip content={s.instructions ? tr.instructionsOn : tr.instructions}>
            <button type="button" className={cn(iconBtn, "relative")} onClick={() => set({ instructionsOpen: true })} aria-label={s.instructions ? tr.instructionsOnLabel : tr.instructions}>
              <ScrollText className="size-4" aria-hidden />
              {s.instructions && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-primary" aria-hidden />}
            </button>
          </Tooltip>
          <Tooltip content={tr.tips}>
            <button type="button" className={iconBtn} onClick={() => set({ tipsOpen: true })} aria-label={tr.tips}>
              <Lightbulb className="size-4" aria-hidden />
            </button>
          </Tooltip>
          <Tooltip content={tr.history}>
            <button type="button" className={iconBtn} onClick={() => onOpen("history")} aria-label={tr.history}>
              <History className="size-4" aria-hidden />
            </button>
          </Tooltip>
          {isEnabled("builderGithub") && (
            <Tooltip content={s.github ? tr.githubSync(s.github.sync) : tr.connectGithub}>
              <button type="button" className={cn(iconBtn, "relative")} onClick={() => onOpen("github")} aria-label={s.github ? tr.githubLabel(s.github.sync) : tr.connectGithub}>
                <Github />
                {s.github && <span className={cn("absolute right-1.5 top-1.5 size-2 rounded-full", s.github.sync === "synced" ? "bg-severity-pass" : "bg-severity-medium")} aria-hidden />}
              </button>
            </Tooltip>
          )}
          <PresenceAvatars />
          {isEnabled("shareLinks") && <SharePopover />}
        </div>
        <Button size="sm" onClick={() => onOpen("publish")} className="hidden sm:inline-flex">
          <Rocket aria-hidden /> {tr.publish}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger className={cn(iconBtn, "md:hidden")} aria-label={tr.more}>
            <MoreVertical className="size-4" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onSelect={() => onOpen("publish")}>
              <Rocket aria-hidden /> {tr.publish}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => set({ instructionsOpen: true })}>
              <ScrollText aria-hidden /> {tr.instructions}{s.instructions ? tr.on : ""}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => set({ tipsOpen: true })}>
              <Lightbulb aria-hidden /> {tr.tips}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onOpen("history")}>
              <History aria-hidden /> {tr.history}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={undoStep} disabled={!undo.length}>
              <Undo2 aria-hidden /> {tr.undo}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={redoStep} disabled={!redo.length}>
              <Redo2 aria-hidden /> {tr.redo}
            </DropdownMenuItem>
            {isEnabled("builderGithub") && (
              <DropdownMenuItem onSelect={() => onOpen("github")}>
                <Github /> {tr.github}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
