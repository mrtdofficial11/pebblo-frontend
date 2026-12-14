import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Gauge } from "lucide-react";
import { toast } from "@/lib/toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, Input, Select, Skeleton, Toggle } from "@/components/ui/primitives";
import { useUsage } from "@/features/app/queries";
import { billingService } from "@/services";
import type { SpendControls } from "@/types";
import { useStrings } from "@/i18n";

const key = ["spend-controls"] as const;

/** Workspace credit cap, usage warning and "ask before big requests". */
export function SpendControlsCard() {
  const tr = useStrings().billingFlow.spend;
  const qc = useQueryClient();
  const { data: saved, isPending } = useQuery({ queryKey: key, queryFn: billingService.getSpendControls });
  const { data: usage } = useUsage();
  const [draft, setDraft] = useState<SpendControls | null>(null);
  useEffect(() => setDraft(saved ?? null), [saved]);

  // Links to /app/billing#spending (from the builder) land on this card.
  const { hash } = useLocation();
  const loaded = !!saved;
  useEffect(() => {
    if (hash === "#spending" && loaded) document.getElementById("spending")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash, loaded]);

  const save = useMutation({
    mutationFn: billingService.saveSpendControls,
    onSuccess: (c) => {
      qc.setQueryData(key, c);
      qc.invalidateQueries({ queryKey: ["usage"] });
      toast.success(tr.saved);
    },
    onError: () => toast.error(tr.failed),
  });

  const allowance = usage?.credits.total ?? 0;
  const used = usage?.credits.used ?? 0;
  const cap = draft?.monthlyCap ?? null;
  const capInvalid = cap !== null && (!Number.isInteger(cap) || cap < 1);
  const capNote = capInvalid
    ? tr.capInvalid
    : cap !== null && cap > allowance
      ? tr.capHigh(allowance)
      : tr.usedSoFar(used);
  const changed = JSON.stringify(draft) !== JSON.stringify(saved);

  return (
    <Card id="spending" className="scroll-mt-20 p-6">
      <h2 className="flex items-center gap-2 font-semibold"><Gauge className="size-5 text-primary" aria-hidden /> {tr.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{tr.intro}</p>

      {isPending || !draft ? (
        <Skeleton className="mt-4 h-40" />
      ) : (
        <form
          className="mt-5 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!capInvalid) save.mutate(draft);
          }}
        >
          <div className="space-y-3">
            <Toggle
              checked={draft.monthlyCap !== null}
              onChange={(on) => setDraft({ ...draft, monthlyCap: on ? Math.max(used + 10, Math.round(allowance * 0.5)) : null })}
              label={tr.capToggle}
              hint={tr.capHint}
            />
            {draft.monthlyCap !== null && (
              <div className="ml-12 max-w-xs">
                <label htmlFor="cap" className="text-sm font-medium">{tr.capLabel}</label>
                <div className="mt-1 flex items-center gap-2">
                  <Input
                    id="cap"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={allowance}
                    value={Number.isNaN(draft.monthlyCap) ? "" : draft.monthlyCap}
                    onChange={(e) => setDraft({ ...draft, monthlyCap: e.target.value === "" ? NaN : Number(e.target.value) })}
                    aria-invalid={capInvalid}
                    aria-describedby="cap-help"
                    className="w-28"
                  />
                  <span className="text-sm text-muted-foreground">{tr.ofCredits(allowance)}</span>
                </div>
                <p id="cap-help" className={capInvalid ? "mt-1 text-xs text-severity-high" : "mt-1 text-xs text-muted-foreground"}>
                  {capNote}
                </p>
              </div>
            )}
          </div>

          <label className="block text-sm">
            <span className="font-medium">{tr.warn}</span>
            <Select
              value={draft.alertAt ?? "off"}
              onChange={(e) => setDraft({ ...draft, alertAt: e.target.value === "off" ? null : Number(e.target.value) })}
              className="mt-1 h-9 w-auto"
            >
              <option value={50}>{tr.pctOf(50, draft.monthlyCap !== null)}</option>
              <option value={80}>{tr.pctOf(80, draft.monthlyCap !== null)}</option>
              <option value={90}>{tr.pctOf(90, draft.monthlyCap !== null)}</option>
              <option value="off">{tr.noWarn}</option>
            </Select>
          </label>

          <label className="block text-sm">
            <span className="font-medium">{tr.ask}</span>
            <Select
              value={draft.confirmFrom ?? "off"}
              onChange={(e) => setDraft({ ...draft, confirmFrom: e.target.value === "off" ? null : Number(e.target.value) })}
              className="mt-1 h-9 w-auto"
            >
              <option value={2}>{tr.askFrom(2)}</option>
              <option value={3}>{tr.askFrom(3)}</option>
              <option value="off">{tr.never}</option>
            </Select>
            <span className="mt-1 block text-xs text-muted-foreground">{tr.askHint}</span>
          </label>

          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={!changed || save.isPending || capInvalid}>
              {save.isPending ? tr.saving : tr.save}
            </Button>
            {changed && <Button type="button" size="sm" variant="ghost" onClick={() => setDraft(saved ?? null)}>{tr.cancel}</Button>}
          </div>
        </form>
      )}
    </Card>
  );
}
