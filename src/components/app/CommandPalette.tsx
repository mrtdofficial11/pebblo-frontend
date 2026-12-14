import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { FolderKanban, Import, Moon, Plus, ScanSearch, Search, type LucideIcon } from "lucide-react";
import { useProjects } from "@/features/app/queries";
import { useAppUi } from "@/hooks/use-app-ui";
import { isDarkNow, usePreferences } from "@/hooks/use-preferences";
import { cn } from "@/lib/utils";
import { primaryNav, secondaryNav } from "./nav";
import { useStrings } from "@/i18n";

interface Command {
  id: string;
  group: "actions" | "projects" | "pages";
  label: string;
  icon: LucideIcon;
  run: () => void;
}

/** Cmd/Ctrl + K palette: projects, pages and actions with keyboard navigation. */
export function CommandPalette() {
  const { paletteOpen: open, setPaletteOpen: setOpen } = useAppUi();
  const setTheme = usePreferences((s) => s.setTheme);
  const navigate = useNavigate();
  const { data: projects = [] } = useProjects();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const s = useStrings();
  const tr = s.shell.palette;

  const commands = useMemo<Command[]>(() => {
    const go = (to: string) => () => navigate(to);
    return [
      { id: "new", group: "actions", label: tr.newApp, icon: Plus, run: go("/app/new") },
      { id: "import", group: "actions", label: tr.importApp, icon: Import, run: go("/app/import") },
      { id: "check", group: "actions", label: tr.runCheck, icon: ScanSearch, run: go("/app/checks?new=1") },
      { id: "theme", group: "actions", label: tr.toggleTheme, icon: Moon, run: () => setTheme(isDarkNow() ? "light" : "dark") },
      ...projects.map((p) => ({ id: p.id, group: "projects" as const, label: p.name, icon: FolderKanban, run: go(`/app/projects/${p.id}`) })),
      ...[...primaryNav, ...secondaryNav].map((n) => ({ id: n.to, group: "pages" as const, label: s.appNav[n.key], icon: n.icon, run: go(n.to) })),
    ];
  }, [projects, navigate, setTheme, tr, s.appNav]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? commands.filter((c) => c.label.toLowerCase().includes(q)) : commands;
  }, [commands, query]);

  useEffect(() => setActive(0), [query, open]);
  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const run = (c?: Command) => {
    if (!c) return;
    setOpen(false);
    c.run();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(results[active]);
    }
  };

  let lastGroup = "";
  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 animate-in fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[12vh] z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-card border bg-background shadow-soft animate-in fade-in-0 zoom-in-95"
          onKeyDown={onKeyDown}
        >
          <DialogPrimitive.Title className="sr-only">{tr.title}</DialogPrimitive.Title>
          <div className="flex items-center gap-2 border-b px-4">
            <Search className="size-4 text-muted-foreground" aria-hidden />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr.placeholder}
              className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              role="combobox"
              aria-expanded="true"
              aria-controls="palette-list"
              aria-activedescendant={results[active] ? `cmd-${results[active].id}` : undefined}
              aria-label={tr.label}
            />
            <kbd className="rounded border px-1.5 font-mono text-[11px] text-muted-foreground">Esc</kbd>
          </div>
          <ul id="palette-list" role="listbox" className="max-h-80 overflow-y-auto p-2">
            {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted-foreground">{tr.noResults(query)}</li>}
            {results.map((c, i) => {
              const header = c.group !== lastGroup ? c.group : null;
              lastGroup = c.group;
              const Icon = c.icon;
              return (
                <li key={`${c.group}-${c.id}`} role="presentation">
                  {header && <p className="px-3 pb-1 pt-2 text-xs font-semibold text-muted-foreground">{tr.groups[header]}</p>}
                  <div
                    id={`cmd-${c.id}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => run(c)}
                    className={cn("flex h-10 cursor-pointer items-center gap-3 rounded-input px-3 text-sm", i === active && "bg-primary/10 text-primary")}
                  >
                    <Icon className="size-4" aria-hidden />
                    {c.label}
                  </div>
                </li>
              );
            })}
          </ul>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
