import { cn } from "@/lib/utils";

export interface DiffLine {
  kind: "add" | "remove" | "same";
  text: string;
}

/** Unified diff with line numbers and +/- markers (not colour alone). */
export function DiffViewer({ lines, fileName, className }: { lines: DiffLine[]; fileName: string; className?: string }) {
  let n = 0;
  return (
    <figure className={cn("overflow-hidden rounded-card border bg-slate-950 text-slate-100", className)}>
      <figcaption className="flex items-center justify-between border-b border-white/10 px-4 py-2 font-mono text-xs text-slate-400">
        <span>{fileName}</span>
        <span>
          <span className="text-emerald-400">+{lines.filter((l) => l.kind === "add").length}</span>{" "}
          <span className="text-rose-400">-{lines.filter((l) => l.kind === "remove").length}</span>
        </span>
      </figcaption>
      <pre className="overflow-x-auto py-2 font-mono text-[13px] leading-6">
        {lines.map((line, i) => {
          if (line.kind !== "remove") n += 1;
          return (
            <div
              key={i}
              className={cn(
                "grid grid-cols-[3rem_1.5rem_1fr] px-2",
                line.kind === "add" && "bg-emerald-500/15",
                line.kind === "remove" && "bg-rose-500/15",
              )}
            >
              <span className="select-none pr-3 text-right text-slate-500">{line.kind === "remove" ? "" : n}</span>
              <span
                className={cn(
                  "select-none",
                  line.kind === "add" && "text-emerald-400",
                  line.kind === "remove" && "text-rose-400",
                )}
                aria-label={line.kind === "add" ? "added" : line.kind === "remove" ? "removed" : undefined}
              >
                {line.kind === "add" ? "+" : line.kind === "remove" ? "-" : " "}
              </span>
              <code className="whitespace-pre">{line.text}</code>
            </div>
          );
        })}
      </pre>
    </figure>
  );
}

/** Realistic example: a Supabase table with row-level security off, then the fixed policy. */
export const rlsFixDiff: DiffLine[] = [
  { kind: "same", text: "-- supabase/policies.sql" },
  { kind: "same", text: "create table public.orders (" },
  { kind: "same", text: "  id uuid primary key default gen_random_uuid()," },
  { kind: "same", text: "  user_id uuid references auth.users not null," },
  { kind: "same", text: "  total_paise integer not null" },
  { kind: "same", text: ");" },
  { kind: "remove", text: "alter table public.orders disable row level security;" },
  { kind: "add", text: "alter table public.orders enable row level security;" },
  { kind: "add", text: "" },
  { kind: "add", text: "create policy \"Customers read their own orders\"" },
  { kind: "add", text: "  on public.orders for select" },
  { kind: "add", text: "  using (auth.uid() = user_id);" },
  { kind: "add", text: "" },
  { kind: "add", text: "create policy \"Customers create their own orders\"" },
  { kind: "add", text: "  on public.orders for insert" },
  { kind: "add", text: "  with check (auth.uid() = user_id);" },
];
