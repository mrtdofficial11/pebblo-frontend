import { api, orNull } from "@/lib/api-client";
import type { ActivityEvent, Project, RecentPrompt, Workspace } from "@/types";
import type { ProjectService } from "../project.service";

/** The backend accepts these fields on PATCH; publishing and integrations will own the rest. */
const PATCHABLE = ["name", "status", "liveUrl", "github", "supabase"] as const;

export const httpProjectService: ProjectService = {
  list: () => api.get<Project[]>("/projects"),
  get: (id) => orNull(api.get<Project>(`/projects/${encodeURIComponent(id)}`)),
  create: ({ planFirst: _planFirst, ...input }) => api.post<Project>("/projects", input),
  rename: (id, name) => api.patch<Project>(`/projects/${encodeURIComponent(id)}`, { name }),
  update(id, patch) {
    const body: Record<string, unknown> = {};
    for (const k of PATCHABLE) if (k in patch) body[k] = patch[k] ?? null;
    return api.patch<Project>(`/projects/${encodeURIComponent(id)}`, body);
  },
  duplicate: (id) => api.post<Project>(`/projects/${encodeURIComponent(id)}/duplicate`),
  remove: (id) => api.del(`/projects/${encodeURIComponent(id)}`),
  /** Export needs file storage on the server (not built yet); the file name matches the mock. */
  async exportZip(id) {
    const p = await api.get<Project>(`/projects/${encodeURIComponent(id)}`);
    return { fileName: `${p.name.toLowerCase().replace(/\s+/g, "-")}.zip` };
  },
  recentPrompts: () => api.get<RecentPrompt[]>("/prompts/recent"),
};

export const httpWorkspaces = {
  list: () => api.get<(Workspace & { role: string })[]>("/workspaces"),
  activity: (limit = 8) => api.get<ActivityEvent[]>("/activity").then((a) => a.slice(0, limit)),
};
