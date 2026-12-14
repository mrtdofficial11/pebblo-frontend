import { useEffect, useState } from "react";
import { toast } from "@/lib/toast";
import { Check, PauseCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Select, Textarea } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/overlays";
import { BillingCycleToggle, CurrencyToggle } from "@/components/layout/toggles";
import { plans, planPrice, type Plan } from "@/config/plans";
import { billingService } from "@/services";
import { usePreferences } from "@/hooks/use-preferences";
import { formatCurrency } from "@/lib/currency";
import { formatDate } from "@/lib/date";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import type { Subscription } from "@/types";
import { useCheckout } from "./CheckoutDialog";
import { useRefreshBilling } from "./queries";
import { useStrings } from "@/i18n";

export function ChangePlanDialog({ open, onOpenChange, current }: { open: boolean; onOpenChange: (o: boolean) => void; current: Subscription }) {
  const tr = useStrings().billingFlow.change;
  const { currency, cycle } = usePreferences();
  const [pick, setPick] = useState<Plan["id"]>(current.plan);
  const [busy, setBusy] = useState(false);
  const openCheckout = useCheckout((s) => s.open);
  const refresh = useRefreshBilling();
  useEffect(() => {
    if (open) setPick(current.plan);
  }, [open, current.plan]);

  const plan = plans.find((p) => p.id === pick)!;
  const price = planPrice(plan, cycle);
  const currentPlan = plans.find((p) => p.id === current.plan)!;
  // Paying more, or switching monthly to annual, is paid at checkout now; anything cheaper waits for the renewal.
  const isUpgrade = plan.monthly[currency] > currentPlan.monthly[currency] || (plan.id === current.plan && current.cycle === "monthly" && cycle === "annual" && price[currency] > 0);
  const unchanged = pick === current.plan && cycle === current.cycle;

  const apply = async () => {
    trackEvent("upgrade_clicked", { plan: pick, cycle, currency });
    const finish = async (_order?: unknown, serverFulfilled = false) => {
      const next = serverFulfilled ? null : await billingService.changePlan(pick, cycle, currency);
      refresh();
      toast.success(next?.scheduledChange ? tr.scheduled(plan.name, formatDate(next.scheduledChange.at)) : tr.nowOn(plan.name));
      onOpenChange(false);
    };
    if (price[currency] === 0 || !isUpgrade) {
      setBusy(true);
      await finish().finally(() => setBusy(false));
      return;
    }
    onOpenChange(false);
    openCheckout({ item: tr.item(plan.name, cycle), price, purchase: { kind: "plan", plan: pick as "starter" | "pro" | "agency", cycle }, onPaid: finish });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogTitle>{tr.title}</DialogTitle>
        <div className="mt-4 flex flex-wrap gap-2">
          <CurrencyToggle />
          <BillingCycleToggle />
        </div>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" role="radiogroup" aria-label={tr.plans}>
          {plans.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                role="radio"
                aria-checked={pick === p.id}
                onClick={() => setPick(p.id)}
                className={cn("flex h-full w-full flex-col rounded-card border p-4 text-left", pick === p.id ? "border-primary ring-1 ring-primary" : "hover:border-primary/60")}
              >
                <span className="flex items-center justify-between font-semibold">
                  {p.name} {p.id === current.plan && <span className="rounded-pill bg-muted px-2 text-[11px]">{tr.current}</span>}
                </span>
                <span className="mt-1 text-xl font-bold">{formatCurrency(planPrice(p, cycle)[currency], currency)}</span>
                <span className="text-xs text-muted-foreground">{cycle === "annual" ? tr.perYear : tr.perMonth}</span>
                <ul className="mt-3 space-y-1 text-xs">
                  {p.features.slice(0, 4).map((f) => (
                    <li key={f} className="flex gap-1.5"><Check className="mt-0.5 size-3 shrink-0 text-severity-pass" aria-hidden />{f}</li>
                  ))}
                </ul>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted-foreground">
          {unchanged ? tr.same : isUpgrade ? (currentPlan.monthly[currency] === 0 ? tr.upgradeFromFree : tr.upgradeNote) : tr.downgradeNote(formatDate(current.renewsAt))}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>{tr.cancel}</Button>
          <Button onClick={apply} disabled={unchanged} loading={busy}>{isUpgrade ? tr.upgrade(plan.name) : tr.switchTo(plan.name)}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Two-step cancel with "Keep my plan" as the default and "Pause instead" as an alternative. */
export function CancelDialog({ open, onOpenChange, current }: { open: boolean; onOpenChange: (o: boolean) => void; current: Subscription }) {
  const tr = useStrings().billingFlow.cancel;
  const [step, setStep] = useState<1 | 2>(1);
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const [busy, setBusy] = useState(false);
  const refresh = useRefreshBilling();
  useEffect(() => {
    if (open) (setStep(1), setReason(""), setDetail(""));
  }, [open]);

  const run = async (fn: () => Promise<unknown>, message: string) => {
    setBusy(true);
    try {
      await fn();
      refresh();
      toast.success(message);
      onOpenChange(false);
    } catch {
      toast.error(tr.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{step === 1 ? tr.before : tr.confirm}</DialogTitle>
        {step === 1 ? (
          <div className="mt-4 space-y-4">
            <Field id="cancel-reason" label={tr.reason}>
              <Select id="cancel-reason" value={reason} onChange={(e) => setReason(e.target.value)}>
                <option value="">{tr.choose}</option>
                {tr.reasons.map((r) => <option key={r}>{r}</option>)}
              </Select>
            </Field>
            <Field id="cancel-detail" label={tr.detail}>
              <Textarea id="cancel-detail" rows={3} value={detail} onChange={(e) => setDetail(e.target.value)} />
            </Field>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="ghost" disabled={!reason} onClick={() => setStep(2)}>{tr.continue}</Button>
              <Button onClick={() => onOpenChange(false)}>{tr.keep}</Button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <DialogDescription>{tr.on(formatDate(current.renewsAt))}</DialogDescription>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {tr.effects.map((e) => <li key={e}>{e}</li>)}
            </ul>
            <div className="rounded-card border bg-surface p-3 text-sm">
              <p className="flex items-center gap-2 font-medium"><PauseCircle className="size-4 text-primary" aria-hidden /> {tr.breakTitle}</p>
              <p className="mt-1 text-muted-foreground">{tr.breakBody(formatDate(current.renewsAt))}</p>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="ghost" loading={busy} onClick={() => run(() => billingService.cancel(reason, detail), tr.ends)}>{tr.cancelPlan}</Button>
              <Button variant="secondary" loading={busy} onClick={() => run(() => billingService.pause(), tr.paused(formatDate(current.renewsAt)))}>{tr.pause}</Button>
              <Button onClick={() => onOpenChange(false)}>{tr.keep}</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
