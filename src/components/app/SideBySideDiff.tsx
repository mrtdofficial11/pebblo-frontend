import { lineDiff } from "@/lib/line-diff";
import { cn } from "@/lib/utils";
import { useStrings } from "@/i18n";

interface Row {
  left?: { n: number; text: string; kind: "same" | "remove" };
  right?: { n: number; text: string; kind: "same" | "add" };
}

/** Pair removed and added lines so changes sit side by side. */
function toRows(before: string, after: string): Row[] {
  const lines = lineDiff(before, after);
  const rows: Row[] = [];
  let l = 0;
  let r = 0;
  let i = 0;
  while (i < lines.length) {
    if (lines[i].kind === "same") {
      rows.push({ left: { n: ++l, text: lines[i].text, kind: "same" }, right: { n: ++r, text: lines[i].text, kind: "same" } });
      i++;
      continue;
    }
    const removed: string[] = [];
    const added: string[] = [];
    while (i < lines.length && lines[i].kind !== "same") {
      (lines[i].kind === "remove" ? removed : added).push(lines[i].text);
      i++;
    }
    for (let k = 0; k < Math.max(removed.length, added.length); k++) {
      rows.push({
        left: k < removed.length ? { n: ++l, text: removed[k], kind: "remove" } : undefined,
        right: k < added.length ? { n: ++r, text: added[k], kind: "add" } : undefined,
      });
    }
  }
  return rows;
}

function Cell({ side }: { side?: Row["left"] | Row["right"] }) {
  const d = useStrings().shell.diff;
  if (!side) return <div className="bg-slate-900/60" />;
  const mark = side.kind === "remove" ? "-" : side.kind === "add" ? "+" : " ";
  return (
    <div className={cn("grid grid-cols-[2.5rem_1rem_1fr]", side.kind === "remove" && "bg-rose-500/15", side.kind === "add" && "bg-emerald-500/15")}>
      <span className="select-none pr-2 text-right text-slate-500">{side.n}</span>
      <span className={cn("select-none", side.kind === "remove" && "text-rose-400", side.kind === "add" && "text-emerald-400")} aria-label={side.kind === "same" ? undefined : side.kind === "add" ? d.added : d.removed}>
        {mark}
      </span>
      <code className="whitespace-pre">{side.text}</code>
    </div>
  );
}

export function SideBySideDiff({ before, after, file }: { before: string; after: string; file: string }) {
  const d = useStrings().shell.diff;
  const rows = toRows(before, after);
  return (
    <figure className="overflow-hidden rounded-card border bg-slate-950 text-slate-100">
      <figcaption className="grid grid-cols-2 border-b border-white/10 font-mono text-xs text-slate-400">
        <span className="px-3 py-2">{d.before} · {file}</span>
        <span className="border-l border-white/10 px-3 py-2">{d.after}</span>
      </figcaption>
      <div className="max-h-80 overflow-auto py-1 font-mono text-[12px] leading-6">
        {rows.map((row, i) => (
          <div key={i} className="grid min-w-[640px] grid-cols-2 [&>*:last-child]:border-l [&>*:last-child]:border-white/10">
            <Cell side={row.left} />
            <Cell side={row.right} />
          </div>
        ))}
      </div>
    </figure>
  );
}
