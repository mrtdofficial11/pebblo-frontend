import { ArrowDownRight, ArrowUpRight, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/primitives";
import { ScoreRing, scoreGrade } from "@/components/marketing/ScoreRing";
import { SeverityPill } from "@/components/marketing/SeverityPill";
import { cn } from "@/lib/utils";
import type { Category, ScanRecord, Severity } from "@/types";
import { useStrings, type Strings } from "@/i18n";

/** Report categories, each averaged from one or more scan categories. */
const groups: { id: keyof Strings["checks"]["groups"]; cats: Category[] }[] = [
  { id: "security", cats: ["secrets", "login", "headers", "abuse"] },
  { id: "database", cats: ["database"] },
  { id: "payments", cats: ["payments"] },
  { id: "deploy", cats: ["deploy", "packages"] },
  { id: "performance", cats: ["performance"] },
  { id: "seo", cats: ["seo"] },
  { id: "store", cats: ["store"] },
];

const barColor = (v: number) => (v >= 85 ? "bg-severity-pass" : v >= 65 ? "bg-severity-low" : v >= 45 ? "bg-severity-medium" : "bg-severity-critical");

export function ScoreSection({ scan, compareTo, rechecking }: { scan: ScanRecord; compareTo?: ScanRecord; rechecking: boolean }) {
  const s = useStrings().checks;
  const tr = s.score;
  const score = scan.score ?? 0;
  const delta = compareTo?.score !== undefined ? score - compareTo.score : undefined;
  const cs = scan.categoryScores;

  return (
    <Card className="grid gap-8 p-6 lg:grid-cols-[auto_1fr_auto]">
      <div className="flex flex-col items-center gap-2">
        <div className="relative">
          <ScoreRing score={score} size={150} />
          {rechecking && (
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-background/80 text-sm font-medium" aria-live="polite">
              <Loader2 className="mr-1.5 size-4 animate-spin" aria-hidden /> {tr.rechecking}
            </span>
          )}
        </div>
        <p className="font-semibold">{scoreGrade(score)}</p>
        {delta !== undefined && delta !== 0 && (
          <p className={cn("flex items-center gap-1 text-sm font-medium", delta > 0 ? "text-severity-pass" : "text-severity-critical")}>
            {delta > 0 ? <ArrowUpRight className="size-4" aria-hidden /> : <ArrowDownRight className="size-4" aria-hidden />}
            {delta > 0 ? "+" : ""}
            {delta} {tr.since}
          </p>
        )}
      </div>
      <div>
        <h2 className="mb-3 text-sm font-semibold">{tr.byCategory}</h2>
        <ul className="space-y-2.5">
          {groups.map((g) => {
            const v = cs ? Math.round(g.cats.reduce((sum, c) => sum + cs[c], 0) / g.cats.length) : 0;
            return (
              <li key={g.id} className="grid grid-cols-[110px_1fr_36px] items-center gap-3 text-sm">
                <span>{s.groups[g.id]}</span>
                <span className="h-2 overflow-hidden rounded-pill bg-muted" aria-hidden>
                  <span className={cn("block h-full rounded-pill transition-all duration-500", barColor(v))} style={{ width: `${v}%` }} />
                </span>
                <span className="text-right font-semibold tabular-nums">{v}<span className="sr-only">{tr.outOf}</span></span>
              </li>
            );
          })}
        </ul>
      </div>
      <div>
        <h2 className="mb-3 text-sm font-semibold">{tr.openFindings}</h2>
        <ul className="space-y-2">
          {(["critical", "high", "medium", "low"] as Severity[]).map((s) => (
            <li key={s} className="flex items-center justify-between gap-6">
              <SeverityPill severity={s} />
              <span className="text-lg font-bold tabular-nums">{scan.counts?.[s] ?? 0}</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
