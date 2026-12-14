import { USE_MOCKS } from "@/lib/api-client";
import { create } from "zustand";
import { toast } from "@/lib/toast";
import { activityService, scanService, type ScanProgress } from "@/services";
import { queryClient } from "@/lib/query-client";
import { trackEvent } from "@/lib/analytics";
import { getStrings } from "@/i18n";

interface RunnerState {
  /** Progress of scans running in this browser tab, by scan id. */
  running: Record<string, ScanProgress>;
  start: (projectId: string) => Promise<string>;
}

const refresh = () => {
  for (const key of [["scans"], ["scan"], ["projects"], ["recent-scans"], ["notifications"], ["builder-state"]]) {
    queryClient.invalidateQueries({ queryKey: key });
  }
};

/**
 * Runs scans outside any screen, so leaving the page does not cancel them.
 * A toast and a notification arrive when a scan finishes.
 */
export const useScanRunner = create<RunnerState>((set) => ({
  running: {},
  start: async (projectId) => {
    trackEvent("scan_started", { projectId });
    const scan = await scanService.startScan(projectId);
    set((s) => ({ running: { ...s.running, [scan.id]: { done: 0, found: 0 } } }));
    refresh();
    scanService
      .run(scan.id, (p) => set((s) => ({ running: { ...s.running, [scan.id]: p } })))
      .then((done) => {
        const href = `/app/projects/${done.projectId}/check/${done.id}`;
        if (USE_MOCKS) {
          // Mock: the notification lands 20 seconds after the scan finishes, like a real-time update.
          setTimeout(() => {
            activityService.notify(`Launch Check finished on ${done.projectName}: ${done.score}/100`, href);
            queryClient.invalidateQueries({ queryKey: ["notifications"] });
          }, 20_000);
        } else {
          // The server made the notification when the check finished.
          queryClient.invalidateQueries({ queryKey: ["notifications"] });
        }
        const t = getStrings().checks.toasts;
        toast.success(t.finished(done.score ?? 0), {
          description: t.finishedDesc(done.projectName, done.counts?.critical ?? 0),
          action: { label: t.viewReport, onClick: () => window.dispatchEvent(new CustomEvent("sr-navigate", { detail: href })) },
        });
      })
      .catch((e: Error) => toast.error(getStrings().checks.toasts.failed, { description: e.message }))
      .finally(() => {
        set((s) => {
          const running = { ...s.running };
          delete running[scan.id];
          return { running };
        });
        refresh();
      });
    return scan.id;
  },
}));
