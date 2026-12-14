import { useEffect } from "react";
import { create } from "zustand";
import { Tooltip } from "@/components/ui/menus";
import { presenceService, type Presence } from "@/services/presence.service";
import { cn } from "@/lib/utils";
import { useBuilder } from "./store";
import { getStrings, useStrings } from "@/i18n";

export const usePresence = create<{ people: Presence[] }>(() => ({ people: [] }));

/** Teammate editing this file, if any. */
export const useEditingFile = (path?: string) => usePresence((s) => s.people.find((p) => p.activity === "editing" && p.where === path));

/** Subscribe once per open project. Mounted by the builder page. */
export function usePresenceChannel() {
  const projectId = useBuilder((s) => s.project?.id);
  const fileKey = useBuilder((s) => s.s?.files.map((f) => f.path).join("|") ?? "");
  useEffect(() => {
    if (!projectId) return;
    const stop = presenceService.subscribe(projectId, fileKey.split("|").filter(Boolean), (people) => usePresence.setState({ people }));
    return () => {
      stop();
      usePresence.setState({ people: [] });
    };
    // Re-subscribing on every file edit would reset the channel; the file list only seeds the mock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);
}

const describe = (p: Presence) => {
  const tr = getStrings().builder.presence;
  return p.activity === "editing" ? tr.editing(p.name, p.where ?? "") : tr.viewing(p.name, p.where ?? "");
};

/** Avatars of teammates in this project, for the builder top bar. */
export function PresenceAvatars() {
  const tr = useStrings().builder.presence;
  const people = usePresence((s) => s.people);
  if (people.length === 0) return null;
  return (
    <div className="mr-1 flex items-center -space-x-1.5" role="group" aria-label={tr.here(people.length)}>
      {people.map((p) => (
        <Tooltip key={p.id} content={describe(p)}>
          <span
            tabIndex={0}
            aria-label={describe(p)}
            className={cn("relative flex size-7 items-center justify-center rounded-full text-[11px] font-semibold text-white ring-2 ring-background", p.color)}
          >
            {p.initials}
            <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-severity-pass ring-2 ring-background" aria-hidden />
          </span>
        </Tooltip>
      ))}
    </div>
  );
}

/** Small marker in the file tree for a file a teammate is editing. */
export function FileEditingMarker({ path }: { path: string }) {
  const tr = useStrings().builder.presence;
  const p = useEditingFile(path);
  if (!p) return null;
  return (
    <span className={cn("ml-auto flex size-4 shrink-0 items-center justify-center rounded-full text-[8px] font-bold text-white", p.color)} title={tr.isEditing(p.name)}>
      <span aria-hidden>{p.initials[0]}</span>
      <span className="sr-only">{tr.editingThis(p.name)}</span>
    </span>
  );
}

/** Notice above the editor when a teammate has the same file open. */
export function SameFileNotice({ path }: { path?: string }) {
  const tr = useStrings().builder.presence;
  const p = useEditingFile(path);
  if (!p) return null;
  return (
    <div role="status" className="flex items-center gap-2 border-b bg-severity-medium/10 px-3 py-1.5 text-xs">
      <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white", p.color)} aria-hidden>{p.initials}</span>
      <span><span className="font-medium">{p.name}</span>{tr.sameFile}</span>
    </div>
  );
}
