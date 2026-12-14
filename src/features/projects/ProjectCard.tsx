import { Link } from "react-router-dom";
import { ProjectThumb, ScorePill, SourceBadge, StatusChip } from "@/components/app/badges";
import { timeAgo } from "@/lib/date";
import type { Project } from "@/types";
import { ProjectMenu } from "./ProjectMenu";
import { useStrings } from "@/i18n";

export function ProjectCard({ project }: { project: Project }) {
  const tr = useStrings().projects;
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-card border bg-background shadow-soft transition-colors hover:border-primary/60">
      <ProjectThumb id={project.id} templateId={project.templateId} name={project.name} className="aspect-[1.65] border-b" />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 font-semibold">
            <Link to={`/app/projects/${project.id}`} className="block truncate after:absolute after:inset-0 focus-visible:outline-none">
              {project.name}
            </Link>
          </h3>
          <ProjectMenu project={project} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <SourceBadge source={project.source} />
          <StatusChip status={project.status} />
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <ScorePill score={project.latestScore} />
          <span>{tr.edited(timeAgo(project.updatedAt))}</span>
        </div>
      </div>
    </article>
  );
}

export function ProjectRow({ project }: { project: Project }) {
  return (
    <tr className="border-b last:border-0 hover:bg-surface">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <ProjectThumb id={project.id} name={project.name} compact className="size-10 shrink-0 rounded-input [&_span]:text-base" />
          <Link to={`/app/projects/${project.id}`} className="font-semibold hover:text-primary">
            {project.name}
          </Link>
        </div>
      </td>
      <td className="hidden px-2 py-3 md:table-cell">
        <SourceBadge source={project.source} />
      </td>
      <td className="px-2 py-3">
        <StatusChip status={project.status} />
      </td>
      <td className="hidden px-2 py-3 sm:table-cell">
        <ScorePill score={project.latestScore} />
      </td>
      <td className="hidden px-2 py-3 text-sm text-muted-foreground lg:table-cell">{timeAgo(project.updatedAt)}</td>
      <td className="px-4 py-3 text-right">
        <ProjectMenu project={project} />
      </td>
    </tr>
  );
}
