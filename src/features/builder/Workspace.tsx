import { isEnabled } from "@/config/flags";
import { lazy, Suspense } from "react";
import { Code2, Database, Eye, ScanSearch, Terminal } from "lucide-react";
import { Skeleton } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import type { WorkspaceTab } from "@/types";
import { useBuilder } from "./store";
import { PreviewTab } from "./tabs/PreviewTab";
import { CodeTab } from "./tabs/CodeTab";
import { ConsoleTab, LaunchCheckTab } from "./tabs/CheckAndConsole";
import { useStrings } from "@/i18n";

const DatabaseTab = lazy(() => import("./tabs/DatabaseTab"));

export const workspaceTabs: { id: WorkspaceTab; icon: typeof Eye }[] = [
  { id: "preview", icon: Eye },
  { id: "code", icon: Code2 },
  // Supabase is not connected for real yet, so the Database tab only shows in demo mode.
  ...(isEnabled("supabase") ? [{ id: "database" as const, icon: Database }] : []),
  { id: "check", icon: ScanSearch },
  { id: "console", icon: Terminal },
];

export function WorkspacePanel({ hideTabs = false }: { hideTabs?: boolean }) {
  const tr = useStrings().builder;
  const stored = useBuilder((s) => s.tab);
  // A tab hidden by a flag (saved from an earlier visit) falls back to the preview.
  const tab = workspaceTabs.some((t) => t.id === stored) ? stored : "preview";
  const set = useBuilder((s) => s.set);
  const errors = useBuilder((s) => s.s?.logs.filter((l) => l.level === "error").length ?? 0);
  const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

  return (
    <section aria-label={tr.workspace} className="flex h-full min-h-0 flex-col bg-background">
      {!hideTabs && (
        <div role="tablist" aria-label={tr.workspaceTabs} className="flex shrink-0 gap-1 overflow-x-auto border-b px-2">
          {workspaceTabs.map(({ id, icon: Icon }, i) => {
            const label = tr.tabs[id];
            return (
            <button
              key={id}
              type="button"
              role="tab"
              id={`ws-tab-${id}`}
              aria-selected={tab === id}
              aria-controls="ws-panel"
              title={`${label} (${mac ? "⌘" : "Ctrl"}+${i + 1})`}
              onClick={() => set({ tab: id })}
              className={cn(
                "flex h-10 shrink-0 items-center gap-1.5 border-b-2 px-3 text-sm font-medium transition-colors",
                tab === id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {label}
              {id === "console" && errors > 0 && (
                <span className="rounded-pill bg-severity-critical px-1.5 text-[11px] font-semibold text-white" aria-label={tr.errors(errors)}>
                  {errors}
                </span>
              )}
            </button>
            );
          })}
        </div>
      )}
      <div id="ws-panel" role="tabpanel" aria-labelledby={`ws-tab-${tab}`} className="min-h-0 flex-1">
        {tab === "preview" && <PreviewTab />}
        {tab === "code" && <CodeTab />}
        {tab === "database" && (
          <Suspense fallback={<Skeleton className="m-4 h-64" />}>
            <DatabaseTab />
          </Suspense>
        )}
        {tab === "check" && <LaunchCheckTab />}
        {tab === "console" && <ConsoleTab />}
      </div>
    </section>
  );
}
