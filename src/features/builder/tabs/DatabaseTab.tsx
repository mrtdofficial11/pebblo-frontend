import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Database, KeyRound, Link2, Lock, LockOpen, Play, ShieldAlert } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Badge, Skeleton } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogDescription, DialogTitle, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlays";
import { Tooltip } from "@/components/ui/menus";
import { EmptyState, ErrorState } from "@/components/app/states";
import { databaseService, projectService } from "@/services";
import { cn } from "@/lib/utils";
import type { DbTable } from "@/types";
import { useBuilder } from "../store";
import { useStrings } from "@/i18n";

function ConnectCard() {
  const tr = useStrings().builderData.db;
  const { project, update, setProject } = useBuilder();
  const [open, setOpen] = useState(false);
  const list = useQuery({ queryKey: ["supabase-projects"], queryFn: databaseService.listSupabaseProjects, enabled: open });
  const connect = useMutation({
    mutationFn: (ref: string) => databaseService.connect(project!.id, ref),
    onSuccess: ({ projectRef }) => {
      update((d) => (d.supabase = { projectRef }));
      setProject({ ...project!, supabase: { projectRef, connected: true } });
      projectService.update(project!.id, { supabase: { projectRef, connected: true } }).catch(() => undefined);
      setOpen(false);
      toast.success(tr.connected, { description: projectRef });
    },
    onError: () => toast.error(tr.failed),
  });

  return (
    <div className="mx-auto max-w-md p-6">
      <div className="rounded-card border bg-background p-6">
        <Database className="size-8 text-primary" aria-hidden />
        <h2 className="mt-3 text-lg font-semibold">{tr.connectTitle}</h2>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
          {tr.steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
        <Button className="mt-5" onClick={() => setOpen(true)}>
          <Link2 aria-hidden /> {tr.connect}
        </Button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>{tr.choose}</DialogTitle>
          <DialogDescription className="mt-1">{tr.mock}</DialogDescription>
          <ul className="mt-4 space-y-2">
            {list.isPending ? (
              <>
                <Skeleton className="h-14" />
                <Skeleton className="h-14" />
              </>
            ) : list.isError ? (
              <ErrorState onRetry={() => list.refetch()} className="py-6" />
            ) : (
              list.data.map((p) => (
                <li key={p.ref}>
                  <button type="button" disabled={connect.isPending} onClick={() => connect.mutate(p.ref)} className="flex w-full items-center justify-between rounded-input border p-3 text-left hover:border-primary/60 disabled:opacity-60">
                    <span>
                      <span className="block font-medium">{p.name}</span>
                      <span className="text-xs text-muted-foreground">{p.region}</span>
                    </span>
                    {connect.isPending && connect.variables === p.ref ? <span className="text-xs">{tr.connecting}</span> : <span className="text-xs font-semibold text-primary">{tr.use}</span>}
                  </button>
                </li>
              ))
            )}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DataGrid({ table }: { table: DbTable }) {
  const tr = useStrings().builderData.db;
  const [sort, setSort] = useState<{ col: string; dir: 1 | -1 } | null>(null);
  const rows = useMemo(() => {
    if (!sort) return table.rows;
    return [...table.rows].sort((a, b) => String(a[sort.col] ?? "").localeCompare(String(b[sort.col] ?? ""), undefined, { numeric: true }) * sort.dir);
  }, [table, sort]);
  if (!rows.length) return <p className="p-6 text-sm text-muted-foreground">{tr.noRows}</p>;
  return (
    <div className="overflow-auto">
      <table className="w-full font-mono text-xs">
        <thead className="sticky top-0 bg-surface">
          <tr>
            {table.columns.map((c) => (
              <th key={c.name} scope="col" aria-sort={sort?.col === c.name ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className="border-b px-3 py-2 text-left font-semibold">
                <button type="button" className="flex items-center gap-1" onClick={() => setSort((s) => ({ col: c.name, dir: s?.col === c.name && s.dir === 1 ? -1 : 1 }))}>
                  {c.name}
                  {sort?.col === c.name && (sort.dir === 1 ? <ArrowUp className="size-3" aria-hidden /> : <ArrowDown className="size-3" aria-hidden />)}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b last:border-0 hover:bg-surface">
              {table.columns.map((c) => (
                <td key={c.name} className="whitespace-nowrap px-3 py-2">{r[c.name] === null ? <span className="text-muted-foreground">NULL</span> : String(r[c.name])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function DatabaseTab() {
  const tr = useStrings().builderData.db;
  const { project, s, ask, set } = useBuilder();
  const connected = !!s?.supabase || !!project?.supabase?.connected;
  const tables = useQuery({ queryKey: ["db-tables", project?.id], queryFn: () => databaseService.getTables(project!.id), enabled: connected });
  const [active, setActive] = useState("orders");

  if (!connected) return <ConnectCard />;
  if (tables.isPending) return <div className="grid h-full grid-cols-[180px_1fr] gap-3 p-3"><Skeleton /><Skeleton /></div>;
  if (tables.isError) return <ErrorState onRetry={() => tables.refetch()} className="m-6" />;
  if (!tables.data.length) return <EmptyState title={tr.noTables} body={tr.noTablesBody} className="m-6" />;

  // Tables fixed by the mock AI: the policies file now enables RLS on orders.
  const rlsFixed = s?.files.some((f) => f.path === "supabase/policies.sql" && f.content.includes("alter table public.orders enable row level security"));
  const list = tables.data.map((t) => (t.name === "orders" && rlsFixed ? { ...t, rls: true, policies: [{ name: "Customers read their own orders", command: "select" as const, using: "auth.uid() = customer_id" }] } : t));
  const table = list.find((t) => t.name === active) ?? list[0];

  return (
    <div className="flex h-full min-h-0 flex-col sm:flex-row">
      <nav aria-label={tr.tables} className="flex shrink-0 gap-1 overflow-x-auto border-b p-2 sm:w-48 sm:flex-col sm:border-b-0 sm:border-r">
        {list.map((t) => (
          <button key={t.name} type="button" onClick={() => setActive(t.name)} aria-current={t.name === table.name} className={cn("flex items-center justify-between gap-2 rounded-[6px] px-2.5 py-2 text-left text-sm", t.name === table.name ? "bg-primary/10 text-primary" : "hover:bg-muted")}>
            <span className="font-mono">{t.name}</span>
            {t.rls ? (
              <Badge tone="pass" className="px-1.5"><Lock className="size-3" aria-hidden />{tr.rlsOn}</Badge>
            ) : (
              <Badge tone="danger" className="px-1.5"><LockOpen className="size-3" aria-hidden />{tr.rlsOff}</Badge>
            )}
          </button>
        ))}
        <Tooltip content={tr.soon}>
          <span tabIndex={0} className="mt-auto hidden sm:block">
            <Button size="sm" variant="secondary" disabled className="w-full">
              <Play aria-hidden /> {tr.runSql}
            </Button>
          </span>
        </Tooltip>
      </nav>
      <Tabs defaultValue="data" className="flex min-h-0 min-w-0 flex-1 flex-col">
        <TabsList className="m-2 self-start" aria-label={tr.views(table.name)}>
          <TabsTrigger value="data">{tr.data}</TabsTrigger>
          <TabsTrigger value="schema">{tr.schema}</TabsTrigger>
          <TabsTrigger value="policies">{tr.policies}</TabsTrigger>
        </TabsList>
        <TabsContent value="data" className="min-h-0 flex-1 overflow-auto border-t">
          <DataGrid table={table} />
        </TabsContent>
        <TabsContent value="schema" className="min-h-0 flex-1 overflow-auto border-t">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left text-xs text-muted-foreground">
              <tr><th scope="col" className="px-3 py-2">{tr.cols.column}</th><th scope="col" className="px-3 py-2">{tr.cols.type}</th><th scope="col" className="px-3 py-2">{tr.cols.key}</th><th scope="col" className="px-3 py-2">{tr.cols.nullable}</th></tr>
            </thead>
            <tbody>
              {table.columns.map((c) => (
                <tr key={c.name} className="border-b">
                  <td className="px-3 py-2 font-mono">{c.name}</td>
                  <td className="px-3 py-2 font-mono text-muted-foreground">{c.type}</td>
                  <td className="px-3 py-2">{c.key && <span className="inline-flex items-center gap-1 text-xs"><KeyRound className="size-3" aria-hidden />{c.key}</span>}</td>
                  <td className="px-3 py-2 text-xs">{c.nullable ? tr.yes : tr.no}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TabsContent>
        <TabsContent value="policies" className="min-h-0 flex-1 space-y-3 overflow-auto border-t p-3">
          {!table.rls && (
            <div className="rounded-card border border-severity-critical/40 bg-severity-critical/5 p-4" role="alert">
              <p className="flex items-center gap-2 font-semibold text-severity-critical">
                <ShieldAlert className="size-4" aria-hidden /> {tr.openTitle}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{tr.openBody(table.name)}</p>
              <Button size="sm" className="mt-3" onClick={() => { ask(tr.fixPrompt(table.name), true); set({ tab: "preview" }); }}>
                {tr.fix}
              </Button>
            </div>
          )}
          {table.policies.length === 0 ? (
            <p className="text-sm text-muted-foreground">{tr.noPolicies}</p>
          ) : (
            table.policies.map((p) => (
              <div key={p.name} className="rounded-input border p-3">
                <p className="text-sm font-medium">{p.name}</p>
                <p className="mt-1 font-mono text-xs text-muted-foreground">for {p.command} using ({p.using})</p>
              </div>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
