import { useState } from "react";
import { AlertTriangle, CheckCircle2, CircleSlash, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Health, Incident, IncidentImpact, IncidentStatus, StatusComponent, StatusDay } from "@/services";

/** Status colors always come with an icon and a word, never alone. */
export const HEALTH: Record<Health, { label: string; icon: typeof CheckCircle2; text: string; bar: string }> = {
  up: { label: "Operational", icon: CheckCircle2, text: "text-severity-pass", bar: "bg-severity-pass" },
  degraded: { label: "Degraded", icon: AlertTriangle, text: "text-severity-medium", bar: "bg-severity-medium" },
  down: { label: "Outage", icon: XCircle, text: "text-severity-critical", bar: "bg-severity-critical" },
};

export const STATUS_WORDS: Record<IncidentStatus, string> = {
  investigating: "Investigating",
  identified: "Identified",
  monitoring: "Monitoring",
  resolved: "Resolved",
};
export const IMPACT_WORDS: Record<IncidentImpact, string> = { minor: "Minor", major: "Major", critical: "Critical" };

export function HealthLabel({ health, className }: { health: Health; className?: string }) {
  const h = HEALTH[health];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm font-medium", h.text, className)}>
      <h.icon className="size-4" aria-hidden />
      {h.label}
    </span>
  );
}

const pct = (n: number) => `${(Math.floor(n * 10000) / 100).toFixed(2)}%`;
const longDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const duration = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`);

function dayText(d: StatusDay) {
  if (!d.worst) return "No records yet";
  const parts = [];
  if (d.minutes.down) parts.push(`${duration(d.minutes.down)} down`);
  if (d.minutes.degraded) parts.push(`${duration(d.minutes.degraded)} degraded`);
  if (!parts.length && d.worst !== "up") parts.push("Incident reported");
  return parts.length ? parts.join(", ") : "No problems";
}

/** 90 thin bars, one a day; hover (or tap) a bar for that day. */
export function UptimeBars({ component }: { component: StatusComponent }) {
  const [hover, setHover] = useState<number | null>(null);
  const day = hover === null ? null : component.days[hover];
  return (
    <div>
      <div className="relative" onMouseLeave={() => setHover(null)}>
        <div className="flex h-9 items-stretch gap-[2px]" aria-hidden>
          {component.days.map((d, i) => (
            <div
              key={d.date}
              className="flex flex-1 cursor-default items-end"
              onMouseEnter={() => setHover(i)}
              onClick={() => setHover(i)}
            >
              <div className={cn("h-full w-full rounded-[2px] transition-opacity", d.worst ? HEALTH[d.worst].bar : "bg-muted", hover !== null && hover !== i && "opacity-60")} />
            </div>
          ))}
        </div>
        {day && hover !== null && (
          <div
            className="pointer-events-none absolute bottom-full z-10 mb-2 w-48 -translate-x-1/2 rounded-input border bg-background p-2.5 text-xs shadow-lg"
            style={{ left: `clamp(6rem, ${((hover + 0.5) / component.days.length) * 100}%, calc(100% - 6rem))` }}
            role="tooltip"
          >
            <p className="font-semibold">{longDate(day.date)}</p>
            {day.worst && <HealthLabel health={day.worst} className="mt-1 text-xs" />}
            <p className="mt-1 text-muted-foreground">{dayText(day)}</p>
            {day.uptime !== null && <p className="mt-0.5 tabular-nums text-muted-foreground">{pct(day.uptime)} uptime</p>}
          </div>
        )}
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-muted-foreground">
        <span>90 days ago</span>
        <span>{component.uptime === null ? "No records yet" : `${pct(component.uptime)} uptime`}</span>
        <span>Today</span>
      </div>
      <details className="mt-1 text-xs text-muted-foreground">
        <summary className="cursor-pointer select-none hover:text-foreground">Daily figures for {component.name}</summary>
        <div className="mt-2 max-h-56 overflow-y-auto rounded-input border">
          <table className="w-full text-left">
            <caption className="sr-only">{component.name}: uptime by day, newest first</caption>
            <thead className="sticky top-0 bg-muted text-foreground">
              <tr>
                <th scope="col" className="px-3 py-1.5 font-medium">Day</th>
                <th scope="col" className="px-3 py-1.5 font-medium">State</th>
                <th scope="col" className="px-3 py-1.5 text-right font-medium">Uptime</th>
              </tr>
            </thead>
            <tbody>
              {[...component.days].reverse().filter((d) => d.worst).map((d) => (
                <tr key={d.date} className="border-t">
                  <td className="px-3 py-1.5">{longDate(d.date)}</td>
                  <td className="px-3 py-1.5">{dayText(d)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{d.uptime === null ? "–" : pct(d.uptime)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

export function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground" aria-label="What the bar colors mean">
      {(["up", "degraded", "down"] as const).map((h) => {
        const x = HEALTH[h];
        return (
          <li key={h} className="inline-flex items-center gap-1.5">
            <span className={cn("h-3 w-1.5 rounded-[2px]", x.bar)} aria-hidden />
            <x.icon className={cn("size-3.5", x.text)} aria-hidden />
            {h === "up" ? "No problems" : x.label}
          </li>
        );
      })}
      <li className="inline-flex items-center gap-1.5">
        <span className="h-3 w-1.5 rounded-[2px] bg-muted" aria-hidden />
        <CircleSlash className="size-3.5" aria-hidden />
        No records
      </li>
    </ul>
  );
}

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function IncidentCard({ incident, names, children }: { incident: Incident; names: Record<string, string>; children?: React.ReactNode }) {
  const open = !incident.resolvedAt;
  return (
    <article className={cn("rounded-card border bg-background p-5", open && (incident.impact === "critical" ? "border-severity-critical/50" : "border-severity-medium/50"))}>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold">{incident.title}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {IMPACT_WORDS[incident.impact]} impact · {incident.components.map((c) => names[c] ?? c).join(", ")}
          </p>
        </div>
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", open ? "bg-severity-medium/15 text-foreground" : "bg-muted text-muted-foreground")}>
          {STATUS_WORDS[incident.status]}
        </span>
      </header>
      <ol className="mt-4 space-y-3 border-l pl-4">
        {incident.updates.map((u) => (
          <li key={u.id}>
            <p className="text-sm">
              <span className="font-semibold">{STATUS_WORDS[u.status]}</span> <span className="whitespace-pre-line">— {u.body}</span>
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              <time dateTime={u.createdAt}>{when(u.createdAt)}</time>
            </p>
          </li>
        ))}
      </ol>
      {children}
    </article>
  );
}
