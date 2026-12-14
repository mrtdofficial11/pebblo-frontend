import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Copy, Download, ExternalLink, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/overlays";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/menus";
import { useDeleteProject, useDuplicateProject, useExportProject, useRenameProject } from "@/features/app/queries";
import type { Project } from "@/types";
import { useStrings } from "@/i18n";

function RenameDialog({ project, open, onOpenChange }: { project: Project; open: boolean; onOpenChange: (o: boolean) => void }) {
  const tr = useStrings().projects.rename;
  const [name, setName] = useState(project.name);
  const rename = useRenameProject();
  useEffect(() => {
    if (open) setName(project.name);
  }, [open, project.name]);

  const error = name.trim().length === 0 ? tr.empty : name.trim().length > 60 ? tr.tooLong : undefined;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (error) return;
    onOpenChange(false);
    rename.mutate({ id: project.id, name: name.trim() });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{tr.title}</DialogTitle>
        <form onSubmit={submit} className="mt-4 space-y-4">
          <Field id={`rename-${project.id}`} label={tr.label} error={name !== project.name ? error : undefined}>
            <Input id={`rename-${project.id}`} value={name} onChange={(e) => setName(e.target.value)} autoFocus aria-invalid={!!error} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              {tr.cancel}
            </Button>
            <Button type="submit" disabled={!!error || name.trim() === project.name}>
              {tr.save}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({ project, open, onOpenChange }: { project: Project; open: boolean; onOpenChange: (o: boolean) => void }) {
  const tr = useStrings().projects.remove;
  const [typed, setTyped] = useState("");
  const del = useDeleteProject();
  useEffect(() => {
    if (open) setTyped("");
  }, [open]);
  const match = typed.trim() === project.name;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{tr.title(project.name)}</DialogTitle>
        <DialogDescription className="mt-2">
          {tr.body} {project.liveUrl ? `${tr.offline} ` : ""}
          {tr.keep}
        </DialogDescription>
        <form
          className="mt-4 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!match) return;
            del.mutate(project.id, { onSuccess: () => onOpenChange(false) });
          }}
        >
          <Field id={`delete-${project.id}`} label={tr.confirm(project.name)}>
            <Input id={`delete-${project.id}`} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoFocus />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              {tr.cancel}
            </Button>
            <Button type="submit" className="bg-severity-critical hover:bg-severity-critical/90" disabled={!match} loading={del.isPending}>
              {tr.submit}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Overflow menu: Open, Rename, Duplicate, Export ZIP, Delete. */
export function ProjectMenu({ project }: { project: Project }) {
  const tr = useStrings().projects.menu;
  const navigate = useNavigate();
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const duplicate = useDuplicateProject();
  const exportZip = useExportProject();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="relative z-10 flex size-9 items-center justify-center rounded-input text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label={tr.more(project.name)}
          >
            <MoreHorizontal className="size-4" aria-hidden />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={() => navigate(`/app/projects/${project.id}`)}>
            <ExternalLink aria-hidden /> {tr.open}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setRenaming(true)}>
            <Pencil aria-hidden /> {tr.rename}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => duplicate.mutate(project.id)}>
            <Copy aria-hidden /> {tr.duplicate}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => exportZip.mutate(project.id)}>
            <Download aria-hidden /> {tr.export}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem destructive onSelect={() => setDeleting(true)}>
            <Trash2 aria-hidden /> {tr.delete}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <RenameDialog project={project} open={renaming} onOpenChange={setRenaming} />
      <DeleteDialog project={project} open={deleting} onOpenChange={setDeleting} />
    </>
  );
}
