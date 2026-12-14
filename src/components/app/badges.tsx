import { CircleDashed, Globe, Hammer, AlertTriangle, PencilLine } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ProjectSource, ProjectStatus } from "@/types";
import { TemplateArtwork } from "./TemplateArtwork";
import { projectTemplate } from "@/content/template-documents";
import { useStrings } from "@/i18n";

/** Product names stay as they are; the rest comes from the strings. */
const sourceNames: Record<ProjectSource, string> = {
  built: "",
  github: "GitHub",
  gitlab: "GitLab",
  zip: "",
  lovable: "Lovable",
  bolt: "Bolt",
  replit: "Replit",
  v0: "v0",
  other: "",
};

export function SourceBadge({ source }: { source: ProjectSource }) {
  const b = useStrings().shell.badges;
  const name = b.sources[source] ?? sourceNames[source];
  return (
    <span className="inline-flex items-center gap-1 rounded-pill border px-2 py-0.5 text-xs font-medium text-muted-foreground">
      {source === "built" && <Hammer className="size-3" aria-hidden />}
      {source === "built" ? name : b.from(name)}
    </span>
  );
}

const statusStyle: Record<ProjectStatus, { cls: string; icon: typeof Globe }> = {
  draft: { cls: "bg-muted text-muted-foreground", icon: PencilLine },
  live: { cls: "bg-severity-pass/10 text-severity-pass", icon: Globe },
  needs_attention: { cls: "bg-severity-high/10 text-severity-high", icon: AlertTriangle },
};

export function StatusChip({ status }: { status: ProjectStatus }) {
  const label = useStrings().shell.badges.status[status];
  const { cls, icon: Icon } = statusStyle[status];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-xs font-semibold", cls)}>
      <Icon className="size-3" aria-hidden />
      {label}
    </span>
  );
}

/** Launch Check score pill; text always states the number, not just a colour. */
export function ScorePill({ score }: { score?: number }) {
  const b = useStrings().shell.badges;
  if (score === undefined)
    return (
      <span className="inline-flex items-center gap-1 rounded-pill bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
        <CircleDashed className="size-3" aria-hidden /> {b.notScanned}
      </span>
    );
  const cls =
    score >= 85
      ? "bg-severity-pass/10 text-severity-pass"
      : score >= 70
        ? "bg-severity-low/10 text-severity-low"
        : score >= 50
          ? "bg-severity-medium/10 text-severity-medium"
          : "bg-severity-critical/10 text-severity-critical";
  return (
    <span className={cn("inline-flex items-center rounded-pill px-2 py-0.5 text-xs font-semibold tabular-nums", cls)} aria-label={b.score(score)}>
      {score}/100
    </span>
  );
}

const gradients = [
  "from-indigo-500 to-teal-400",
  "from-violet-500 to-sky-400",
  "from-teal-500 to-emerald-400",
  "from-sky-500 to-indigo-400",
  "from-fuchsia-500 to-indigo-400",
  "from-amber-500 to-rose-400",
];

/** Generated thumbnail: a gradient picked from the project id plus its initial. */
export function ProjectThumb({ id, name, className, compact = false, templateId }: { id: string; name: string; className?: string; compact?: boolean; templateId?: string }) {
  const n = [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
  if (!compact) return <TemplateArtwork templateId={templateId ?? projectTemplate(id, name)} className={className} />;
  return (
    <div className={cn("relative flex items-center justify-center overflow-hidden bg-gradient-to-br text-white", gradients[n % gradients.length], className)} aria-hidden>
      <div className="bg-grid absolute inset-0 opacity-20" />
      <span className="relative text-3xl font-bold drop-shadow">{name.charAt(0).toUpperCase()}</span>
    </div>
  );
}
