import { downloadFromApi } from "@/lib/download";
import { api, ApiError, orNull } from "@/lib/api-client";
import type { Finding, RescanSchedule, ScanRecord, ScanReport, ScanSummary } from "@/types";
import type { ScanService } from "../scan.service";
import type { RescanService } from "../rescan.service";

const enc = encodeURIComponent;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Progress = { scan: ScanRecord; progress: { done: number; found: number } };

export const httpScanService: ScanService = {
  listScans: () => api.get<ScanRecord[]>("/scans"),
  getScan: (scanId) => orNull(api.get<ScanReport>(`/scans/${enc(scanId)}`)),
  startScan: (projectId) => api.post<ScanRecord>(`/projects/${enc(projectId)}/scans`),
  /** The scan runs on the server; this follows its progress until it finishes. */
  async run(scanId, onProgress) {
    let misses = 0;
    for (;;) {
      let p: Progress;
      try {
        p = await api.get<Progress>(`/scans/${enc(scanId)}/progress`);
        misses = 0;
      } catch (e) {
        // A dropped connection should not lose the scan: keep checking for a while.
        if (e instanceof ApiError && e.status === 0 && ++misses < 10) {
          await sleep(2000);
          continue;
        }
        throw e;
      }
      onProgress(p.progress);
      if (p.scan.status === "completed") return p.scan;
      if (p.scan.status === "failed") throw new ApiError(500, "scan_failed", "The scan could not finish. It was not counted against your plan.");
      await sleep(700);
    }
  },
  ignoreFinding: (findingId, reason) => api.post<Finding>(`/findings/${enc(findingId)}/ignore`, { reason }),
  setFindingStatus: (findingId, status) => api.patch<{ finding: Finding; scan: ScanRecord }>(`/findings/${enc(findingId)}`, { status }),
  downloadPdf: (scanId) => downloadFromApi(`/scans/${enc(scanId)}/pdf`, `launch-check-${scanId}.pdf`, "Could not make the PDF. Try again."),
  setPublicLink: (scanId, on) => api.patch<void>(`/scans/${enc(scanId)}`, { publicLink: on }),
};

export const httpRescanService: RescanService = {
  list: () => api.get<RescanSchedule[]>("/rescan-schedules"),
  get: (projectId) => api.get<RescanSchedule>(`/projects/${enc(projectId)}/rescan-schedule`),
  save: ({ projectId, ...s }) => api.put<RescanSchedule>(`/projects/${enc(projectId)}/rescan-schedule`, s),
};

/** Latest finished checks, for the dashboard. */
export async function httpRecentScans(): Promise<ScanSummary[]> {
  const all = await api.get<ScanRecord[]>("/scans");
  return all
    .filter((s) => s.status === "completed")
    .slice(0, 5)
    .map((s) => ({ id: s.id, projectId: s.projectId, projectName: s.projectName, score: s.score ?? 0, critical: s.counts?.critical ?? 0, at: s.startedAt }));
}
