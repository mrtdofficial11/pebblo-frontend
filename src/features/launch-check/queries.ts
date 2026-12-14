import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { scanService } from "@/services";
import { keys } from "@/features/app/queries";
import type { Finding, ScanReport } from "@/types";
import { getStrings } from "@/i18n";

export const scanKeys = {
  list: ["scans"] as const,
  report: (id: string) => ["scan", id] as const,
};

export const useScans = () => useQuery({ queryKey: scanKeys.list, queryFn: scanService.listScans });
export const useScanReport = (id: string) => useQuery({ queryKey: scanKeys.report(id), queryFn: () => scanService.getScan(id) });

function invalidateAll(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: scanKeys.list });
  qc.invalidateQueries({ queryKey: keys.projects });
  qc.invalidateQueries({ queryKey: keys.scans });
}

/** Ignore with an optimistic update and rollback on error. */
export function useIgnoreFinding(scanId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => scanService.ignoreFinding(id, reason),
    onMutate: async ({ id, reason }) => {
      await qc.cancelQueries({ queryKey: scanKeys.report(scanId) });
      const prev = qc.getQueryData<ScanReport | null>(scanKeys.report(scanId));
      if (prev)
        qc.setQueryData<ScanReport>(scanKeys.report(scanId), {
          ...prev,
          findings: prev.findings.map((f) => (f.id === id ? { ...f, status: "ignored", ignoreReason: reason } : f)),
        });
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      qc.setQueryData(scanKeys.report(scanId), ctx?.prev);
      toast.error(getStrings().checks.toasts.ignoreFailed);
    },
    onSuccess: () => toast.success(getStrings().checks.toasts.ignored, { description: getStrings().checks.toasts.ignoredDesc }),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: scanKeys.report(scanId) });
      invalidateAll(qc);
    },
  });
}

export function useSetFindingStatus(scanId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: Finding["status"] }) => scanService.setFindingStatus(id, status),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: scanKeys.report(scanId) });
      invalidateAll(qc);
    },
  });
}
