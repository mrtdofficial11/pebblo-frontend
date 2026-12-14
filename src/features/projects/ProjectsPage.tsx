import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Import, LayoutGrid, List, Plus, Search } from "lucide-react";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/primitives";
import { CardsSkeleton, EmptyState, ErrorState, PageHeader } from "@/components/app/states";
import { useProjects } from "@/features/app/queries";
import { useAppUi } from "@/hooks/use-app-ui";
import { cn } from "@/lib/utils";
import type { Project } from "@/types";
import { ProjectCard, ProjectRow } from "./ProjectCard";
import { useStrings } from "@/i18n";

type SourceFilter = "all" | "built" | "imported";
type StatusFilter = "all" | Project["status"];
type Sort = "edited" | "name" | "score";
const PAGE = 24;

export default function ProjectsPage() {
  const tr = useStrings().projects;
  const { data, isPending, isError, refetch } = useProjects();
  const { projectsView: view, setProjectsView } = useAppUi();
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<SourceFilter>("all");
  const initialStatus = useSearchParams()[0].get("status") as StatusFilter | null;
  const [status, setStatus] = useState<StatusFilter>(initialStatus && ["draft", "live", "needs_attention"].includes(initialStatus) ? initialStatus : "all");
  const [sort, setSort] = useState<Sort>("edited");
  const [shown, setShown] = useState(PAGE);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (data ?? []).filter(
      (p) =>
        (!q || p.name.toLowerCase().includes(q)) &&
        (source === "all" || (source === "built" ? p.source === "built" : p.source !== "built")) &&
        (status === "all" || p.status === status),
    );
    return list.sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name) : sort === "score" ? (b.latestScore ?? -1) - (a.latestScore ?? -1) : b.updatedAt.localeCompare(a.updatedAt),
    );
  }, [data, query, source, status, sort]);

  const filtering = query || source !== "all" || status !== "all";
  const visible = filtered.slice(0, shown);

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <Seo title={tr.seoTitle} description={tr.seoDesc} noindex />
      <PageHeader
        title={tr.title}
        description={data ? tr.count(data.length) : undefined}
        actions={
          <>
            <Button variant="secondary" asChild>
              <Link to="/app/import">
                <Import aria-hidden /> {tr.import}
              </Link>
            </Button>
            <Button asChild>
              <Link to="/app/new">
                <Plus aria-hidden /> {tr.newApp}
              </Link>
            </Button>
          </>
        }
      />

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <label htmlFor="project-search" className="sr-only">
            {tr.search}
          </label>
          <Input id="project-search" type="search" placeholder={tr.search} className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="grid grid-cols-3 gap-2 sm:flex">
          <Select aria-label={tr.source} value={source} onChange={(e) => setSource(e.target.value as SourceFilter)} className="sm:w-36">
            <option value="all">{tr.sources.all}</option>
            <option value="built">{tr.sources.built}</option>
            <option value="imported">{tr.sources.imported}</option>
          </Select>
          <Select aria-label={tr.status} value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} className="sm:w-44">
            <option value="all">{tr.statuses.all}</option>
            <option value="draft">{tr.statuses.draft}</option>
            <option value="live">{tr.statuses.live}</option>
            <option value="needs_attention">{tr.statuses.needs_attention}</option>
          </Select>
          <Select aria-label={tr.sortBy} value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="sm:w-40">
            <option value="edited">{tr.sorts.edited}</option>
            <option value="name">{tr.sorts.name}</option>
            <option value="score">{tr.sorts.score}</option>
          </Select>
        </div>
        <div className="flex rounded-input border p-1" role="radiogroup" aria-label={tr.layout}>
          {(["grid", "list"] as const).map((v) => {
            const Icon = v === "grid" ? LayoutGrid : List;
            return (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={view === v}
                aria-label={v === "grid" ? tr.gridView : tr.listView}
                onClick={() => setProjectsView(v)}
                className={cn("flex size-9 items-center justify-center rounded-[6px]", view === v ? "bg-muted text-foreground" : "text-muted-foreground")}
              >
                <Icon className="size-4" aria-hidden />
              </button>
            );
          })}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {data ? tr.shown(filtered.length) : ""}
      </p>

      {isPending ? (
        <CardsSkeleton count={8} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : filtered.length === 0 ? (
        filtering ? (
          <EmptyState title={tr.noMatchTitle} body={tr.noMatchBody}>
            <Button
              variant="secondary"
              onClick={() => {
                setQuery("");
                setSource("all");
                setStatus("all");
              }}
            >
              {tr.clearFilters}
            </Button>
          </EmptyState>
        ) : (
          <EmptyState title={tr.firstTitle} body={tr.firstBody}>
            <Button asChild>
              <Link to="/app/new">
                <Plus aria-hidden /> {tr.newApp}
              </Link>
            </Button>
            <Button variant="secondary" asChild>
              <Link to="/app/import">
                <Import aria-hidden /> {tr.importApp}
              </Link>
            </Button>
          </EmptyState>
        )
      ) : view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      ) : (
        <div className="relative overflow-x-auto rounded-card border">
          <table className="w-full text-sm">
            <thead className="bg-surface">
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th scope="col" className="px-4 py-2 font-medium">{tr.cols.name}</th>
                <th scope="col" className="hidden px-2 py-2 font-medium md:table-cell">{tr.cols.source}</th>
                <th scope="col" className="px-2 py-2 font-medium">{tr.cols.status}</th>
                <th scope="col" className="hidden px-2 py-2 font-medium sm:table-cell">{tr.cols.score}</th>
                <th scope="col" className="hidden px-2 py-2 font-medium lg:table-cell">{tr.cols.edited}</th>
                <th scope="col" className="px-4 py-2"><span className="sr-only">{tr.cols.actions}</span></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => (
                <ProjectRow key={p.id} project={p} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > shown && (
        <div className="mt-6 flex justify-center">
          <Button variant="secondary" onClick={() => setShown((s) => s + PAGE)}>
            {tr.showMore(filtered.length - shown)}
          </Button>
        </div>
      )}
    </div>
  );
}
