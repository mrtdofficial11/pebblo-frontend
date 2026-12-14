import { mockActivity, mockNotifications, mockTemplates, mockWorkspaces } from "@/mocks/data";
import { launchDb } from "@/mocks/launch/db";
import { accountDb } from "@/mocks/account/db";
import { billingService } from "./billing.service";
import { mockQuery, newId } from "@/mocks/latency";
import { storage } from "@/lib/storage";
import type { ActivityEvent, AppNotification, ScanSummary, Template, Usage, Workspace } from "@/types";
import { api, USE_MOCKS } from "@/lib/api-client";
import { httpWorkspaces } from "./http/projects";
import { httpRecentScans } from "./http/scans";

/* ---------- Templates ---------- */

export interface TemplateService {
  list(): Promise<Template[]>;
}
export const templateService: TemplateService = {
  list: () => mockQuery(mockTemplates, []),
};

/* ---------- Activity and notifications ---------- */

export interface ActivityService {
  recent(limit?: number): Promise<ActivityEvent[]>;
  notifications(): Promise<AppNotification[]>;
  /** Mock mode only: adds a notification in the browser. With the API, the server makes them. */
  notify(text: string, href: string): AppNotification;
  markRead(ids: string[]): Promise<void>;
  /** Latest completed Launch Checks, for the dashboard. */
  recentScans(): Promise<ScanSummary[]>;
}

const NOTIFY_KEY = "sr-runtime-notifications";

export const activityService: ActivityService = {
  recent: (limit = 8) => (USE_MOCKS ? mockQuery(mockActivity.slice(0, limit), []) : httpWorkspaces.activity(limit)),
  notifications: () => {
    if (!USE_MOCKS) return api.get<AppNotification[]>("/notifications");
    const read = new Set(accountDb.read().readNotifications);
    const all = [...storage.get<AppNotification[]>(NOTIFY_KEY, []), ...mockNotifications].map((n) => ({ ...n, read: n.read || read.has(n.id) }));
    return mockQuery(all, []);
  },
  async markRead(ids) {
    if (!USE_MOCKS) return api.post<void>("/notifications/read", { ids });
    accountDb.write((d) => (d.readNotifications = [...new Set([...d.readNotifications, ...ids])]));
  },
  notify(text, href) {
    const n: AppNotification = { id: newId("n"), text, href, read: false, at: new Date().toISOString() };
    storage.set(NOTIFY_KEY, [n, ...storage.get<AppNotification[]>(NOTIFY_KEY, [])].slice(0, 30));
    return n;
  },
  recentScans: () =>
    USE_MOCKS ? mockQuery(
      launchDb
        .read()
        .scans.filter((s) => s.status === "completed")
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
        .slice(0, 5)
        .map((s) => ({ id: s.id, projectId: s.projectId, projectName: s.projectName, score: s.score ?? 0, critical: s.counts?.critical ?? 0, at: s.startedAt })),
      [],
    ) : httpRecentScans(),
};

/* ---------- Usage ---------- */

export interface UsageService {
  get(): Promise<Usage>;
}
/** Usage now comes from the billing store (B4). */
export const usageService: UsageService = { get: () => billingService.getUsage() };

/* ---------- Workspaces ---------- */

export interface WorkspaceService {
  list(): Promise<Workspace[]>;
}
export const workspaceService: WorkspaceService = {
  list: () => (USE_MOCKS ? mockQuery(mockWorkspaces, mockWorkspaces) : httpWorkspaces.list()),
};
