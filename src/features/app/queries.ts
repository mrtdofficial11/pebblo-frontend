import { USE_MOCKS } from "@/lib/api-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import {
  activityService,
  projectService,
  templateService,
  usageService,
  workspaceService,
  type CreateProjectInput,
} from "@/services";
import { trackEvent } from "@/lib/analytics";
import type { Project } from "@/types";
import { getStrings } from "@/i18n";

export const keys = {
  projects: ["projects"] as const,
  project: (id: string) => ["projects", id] as const,
  usage: ["usage"] as const,
  activity: ["activity"] as const,
  scans: ["recent-scans"] as const,
  notifications: ["notifications"] as const,
  templates: ["templates"] as const,
  prompts: ["recent-prompts"] as const,
  workspaces: ["workspaces"] as const,
};

export const useProjects = () => useQuery({ queryKey: keys.projects, queryFn: projectService.list });
export const useUsage = () => useQuery({ queryKey: keys.usage, queryFn: usageService.get });

/** Builder credits left: one balance for the top bar, billing and the builder. */
export function useCreditsLeft() {
  return useCreditLimit().left;
}

/** Credits left this month, and whether the plan allowance or the workspace cap is the limit. */
export function useCreditLimit(): { left: number | undefined; used: number; limit: number; by: "plan" | "cap" } {
  const { data } = useUsage();
  if (!data) return { left: undefined, used: 0, limit: 0, by: "plan" };
  const cap = "creditCap" in data ? (data.creditCap as number | null) : null;
  const byCap = cap !== null && cap < data.credits.total;
  const limit = byCap ? cap : data.credits.total;
  return { left: Math.max(0, limit - data.credits.used), used: data.credits.used, limit, by: byCap ? "cap" : "plan" };
}
export const useActivity = () => useQuery({ queryKey: keys.activity, queryFn: () => activityService.recent(8) });
export const useRecentScans = () => useQuery({ queryKey: keys.scans, queryFn: activityService.recentScans });
/** With the API, the bell checks for new notifications every minute (and when the tab comes back into view). */
export const useNotifications = () =>
  useQuery({ queryKey: keys.notifications, queryFn: activityService.notifications, ...(USE_MOCKS ? {} : { refetchInterval: 60_000 }) });
export const useTemplates = () => useQuery({ queryKey: keys.templates, queryFn: templateService.list });
export const useRecentPrompts = () => useQuery({ queryKey: keys.prompts, queryFn: projectService.recentPrompts });
export const useWorkspaces = () => useQuery({ queryKey: keys.workspaces, queryFn: workspaceService.list });

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProjectInput) => projectService.create(input),
    onSuccess: (p) => {
      trackEvent("project_created", { source: "built" });
      qc.invalidateQueries({ queryKey: keys.projects });
      qc.invalidateQueries({ queryKey: keys.prompts });
      return p;
    },
    onError: () => toast.error(getStrings().projects.toasts.createFailed),
  });
}

/** Rename with an optimistic update and rollback on error. */
export function useRenameProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => projectService.rename(id, name),
    onMutate: async ({ id, name }) => {
      await qc.cancelQueries({ queryKey: keys.projects });
      const prev = qc.getQueryData<Project[]>(keys.projects);
      qc.setQueryData<Project[]>(keys.projects, (list) => list?.map((p) => (p.id === id ? { ...p, name } : p)));
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      qc.setQueryData(keys.projects, ctx?.prev);
      toast.error(getStrings().projects.toasts.renameFailed);
    },
    onSuccess: () => toast.success(getStrings().projects.toasts.renamed),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.projects }),
  });
}

export function useDuplicateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => projectService.duplicate(id),
    onSuccess: (p) => {
      toast.success(getStrings().projects.toasts.created(p.name));
      qc.invalidateQueries({ queryKey: keys.projects });
    },
    onError: () => toast.error(getStrings().projects.toasts.duplicateFailed),
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => projectService.remove(id),
    onSuccess: () => {
      toast.success(getStrings().projects.toasts.deleted);
      qc.invalidateQueries({ queryKey: keys.projects });
    },
    onError: () => toast.error(getStrings().projects.toasts.deleteFailed),
  });
}

export function useExportProject() {
  return useMutation({
    mutationFn: (id: string) => projectService.exportZip(id),
    onSuccess: ({ fileName }) => toast.success(getStrings().projects.toasts.exported(fileName), { description: getStrings().projects.toasts.exportedNote }),
    onError: () => toast.error(getStrings().projects.toasts.exportFailed),
  });
}
