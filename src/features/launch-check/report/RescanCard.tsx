import { Link } from "react-router-dom";
import { CalendarClock, Lock } from "lucide-react";
import { toast } from "@/lib/toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, Select, Skeleton, Toggle } from "@/components/ui/primitives";
import { useSubscription } from "@/features/billing/queries";
import { nextRescanAt, rescanService } from "@/services";
import type { RescanSchedule } from "@/types";
import { useStrings } from "@/i18n";

export const rescanKeys = {
  list: ["rescan-schedules"] as const,
  one: (projectId: string) => ["rescan-schedule", projectId] as const,
};

export const useRescanSchedules = () => useQuery({ queryKey: rescanKeys.list, queryFn: rescanService.list });

const nextRunText = (weekday: number) =>
  nextRescanAt(weekday).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** Weekly automatic re-scan for one project. Pro and Agency only. */
export function RescanCard({ projectId }: { projectId: string }) {
  const tr = useStrings().checks.rescanCard;
  const weekdays = tr.weekdays;
  const qc = useQueryClient();
  const sub = useSubscription();
  const schedule = useQuery({ queryKey: rescanKeys.one(projectId), queryFn: () => rescanService.get(projectId) });
  const save = useMutation({
    mutationFn: rescanService.save,
    onMutate: (next: RescanSchedule) => qc.setQueryData(rescanKeys.one(projectId), next),
    onSuccess: (s) => {
      qc.invalidateQueries({ queryKey: rescanKeys.list });
      toast.success(s.enabled ? tr.on(weekdays[s.weekday]) : tr.off);
    },
    onError: () => {
      qc.invalidateQueries({ queryKey: rescanKeys.one(projectId) });
      toast.error(tr.saveFailed);
    },
  });

  const allowed = sub.data?.plan === "pro" || sub.data?.plan === "agency";
  const s = schedule.data;

  return (
    <Card className="p-6">
      <h2 className="flex items-center gap-2 font-semibold"><CalendarClock className="size-5 text-primary" aria-hidden /> {tr.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{tr.intro}</p>

      {sub.isPending || schedule.isPending ? (
        <Skeleton className="mt-4 h-16" />
      ) : !allowed ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-input border border-dashed p-4 text-sm">
          <span className="flex items-center gap-2 text-muted-foreground"><Lock className="size-4" aria-hidden /> {tr.locked}</span>
          <Button size="sm" variant="secondary" asChild><Link to="/app/billing">{tr.seePlans}</Link></Button>
        </div>
      ) : s ? (
        <div className="mt-4 space-y-4">
          <Toggle
            checked={s.enabled}
            onChange={(enabled) => save.mutate({ ...s, enabled })}
            label={tr.toggle}
            hint={s.enabled ? tr.next(nextRunText(s.weekday)) : tr.offHint}
          />
          {s.enabled && (
            <div className="space-y-4 border-t pt-4">
              <label className="flex flex-wrap items-center gap-3 text-sm">
                <span className="font-medium">{tr.runOn}</span>
                <Select value={s.weekday} onChange={(e) => save.mutate({ ...s, weekday: Number(e.target.value) })} className="h-9 w-auto">
                  {weekdays.map((d, i) => <option key={d} value={i}>{tr.at9(d)}</option>)}
                </Select>
              </label>
              <Toggle
                checked={s.alertOnDrop}
                onChange={(alertOnDrop) => save.mutate({ ...s, alertOnDrop })}
                label={tr.alert}
                hint={<>{tr.alertHint} <Link to="/app/settings?tab=notifications" className="text-primary hover:underline">{tr.settingsLink}</Link>.</>}
              />
            </div>
          )}
        </div>
      ) : null}
    </Card>
  );
}
