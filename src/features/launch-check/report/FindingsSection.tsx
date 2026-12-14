import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input, Select } from "@/components/ui/primitives";
import { EmptyState } from "@/components/app/states";
import type { Category, Finding, Severity } from "@/types";
import { FindingCard, categoryName } from "./FindingCard";
import { useStrings } from "@/i18n";

const severityRank: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };

export function FindingsSection({
  findings,
  onFix,
  onIgnore,
  onReopen,
}: {
  findings: Finding[];
  onFix: (f: Finding) => void;
  onIgnore: (f: Finding) => void;
  onReopen: (f: Finding) => void;
}) {
  const tr = useStrings().checks.findings;
  const [category, setCategory] = useState<"all" | Category>("all");
  const [severity, setSeverity] = useState<"all" | Severity>("all");
  const [status, setStatus] = useState<"all" | Finding["status"]>("open");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"severity" | "file">("severity");

  const categories = useMemo(() => [...new Set(findings.map((f) => f.category))], [findings]);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return findings
      .filter(
        (f) =>
          (category === "all" || f.category === category) &&
          (severity === "all" || f.severity === severity) &&
          (status === "all" || f.status === status) &&
          (!q || `${f.title} ${f.file ?? ""} ${f.explanation}`.toLowerCase().includes(q)),
      )
      .sort((a, b) => (sort === "file" ? (a.file ?? "").localeCompare(b.file ?? "") : severityRank[a.severity] - severityRank[b.severity]));
  }, [findings, category, severity, status, query, sort]);

  const count = (s: Finding["status"]) => findings.filter((f) => f.status === s).length;

  return (
    <section aria-labelledby="findings-heading">
      <h2 id="findings-heading" className="mb-3 text-lg font-semibold">
        {tr.title} <span className="text-sm font-normal text-muted-foreground">{tr.counts(count("open"), count("fixed"), count("ignored"))}</span>
      </h2>
      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:flex">
        <div className="relative lg:flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <label htmlFor="finding-search" className="sr-only">{tr.search}</label>
          <Input id="finding-search" type="search" placeholder={tr.searchPlaceholder} className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <Select aria-label={tr.category} value={category} onChange={(e) => setCategory(e.target.value as typeof category)} className="lg:w-44">
          <option value="all">{tr.allCategories}</option>
          {categories.map((c) => <option key={c} value={c}>{categoryName(c)}</option>)}
        </Select>
        <Select aria-label={tr.severity} value={severity} onChange={(e) => setSeverity(e.target.value as typeof severity)} className="lg:w-36">
          {(["all", "critical", "high", "medium", "low"] as const).map((v) => <option key={v} value={v}>{tr.severities[v]}</option>)}
        </Select>
        <Select aria-label={tr.status} value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="lg:w-32">
          {(["open", "fixed", "ignored", "all"] as const).map((v) => <option key={v} value={v}>{tr.statuses[v]}</option>)}
        </Select>
        <Select aria-label={tr.sortBy} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="lg:w-40">
          <option value="severity">{tr.sorts.severity}</option>
          <option value="file">{tr.sorts.file}</option>
        </Select>
      </div>
      <p className="sr-only" aria-live="polite">{tr.shown(list.length)}</p>
      {list.length === 0 ? (
        <EmptyState
          title={status === "open" && count("open") === 0 ? tr.noOpenTitle : tr.noMatchTitle}
          body={status === "open" && count("open") === 0 ? tr.noOpenBody : tr.noMatchBody}
        />
      ) : (
        <ul className="space-y-3">
          {list.map((f) => (
            <FindingCard key={f.id} finding={f} onFix={() => onFix(f)} onIgnore={() => onIgnore(f)} onReopen={() => onReopen(f)} />
          ))}
        </ul>
      )}
    </section>
  );
}
