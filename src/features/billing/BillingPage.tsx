import { useState } from "react";
import { useLocation } from "react-router-dom";
import { PauseCircle } from "lucide-react";
import { toast } from "@/lib/toast";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Badge, Card, Skeleton } from "@/components/ui/primitives";
import { ErrorState, PageHeader } from "@/components/app/states";
import { plans, planPrice } from "@/config/plans";
import { billingService } from "@/services";
import { usePreferences } from "@/hooks/use-preferences";
import { formatCurrency } from "@/lib/currency";
import { formatDate } from "@/lib/date";
import { trackEvent } from "@/lib/analytics";
import { AddOnsCard, InvoicesCard, UsageCard } from "./billing-sections";
import { AutoRenewCard } from "./AutoRenewCard";
import { BillingDetailsForm } from "./BillingDetailsForm";
import { SpendControlsCard } from "./SpendControlsCard";
import { CancelDialog, ChangePlanDialog } from "./PlanDialogs";
import { useRefreshBilling, useSubscription } from "./queries";
import { useStrings } from "@/i18n";
import { useCheckout } from "./CheckoutDialog";

export default function BillingPage() {
  const tr = useStrings().billingApp;
  const { data: sub, isPending, isError, refetch } = useSubscription();
  const currency = usePreferences((s) => s.currency);
  const refresh = useRefreshBilling();
  // /app/billing/checkout opens straight into the plan picker and checkout.
  // (Not when coming back from Stripe: the checkout dialog shows that result.)
  const location = useLocation();
  const [changing, setChanging] = useState(location.pathname.endsWith("/checkout") && !new URLSearchParams(location.search).has("order"));
  const openCheckout = useCheckout((s) => s.open);
  const [cancelling, setCancelling] = useState(false);

  const openChange = () => {
    trackEvent("upgrade_clicked", { source: "billing" });
    setChanging(true);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <Seo title={tr.seoTitle} description={tr.seoDesc} noindex />
      <PageHeader title={tr.title} description={tr.intro} />

      {isPending ? (
        <Skeleton className="h-36" />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        (() => {
          const plan = plans.find((p) => p.id === sub.plan)!;
          const price = planPrice(plan, sub.cycle)[currency];
          // A pause that has started is resumed by buying the plan again (checkout); before that it just carries on.
          const pauseStarted = sub.status === "paused" && !!sub.pause && !sub.pause.startsAt;
          const resume = () => {
            const done = () => (refresh(), toast.success(tr.activeAgain));
            if (!pauseStarted) return void billingService.resume().then(done);
            const back = plans.find((p) => p.id === sub.pause!.plan)!;
            openCheckout({
              item: tr.resumeItem(back.name),
              price: planPrice(back, sub.pause!.cycle),
              purchase: { kind: "plan", plan: back.id as "starter" | "pro" | "agency", cycle: sub.pause!.cycle },
              onPaid: async (_o, server) => (server || (await billingService.resume()), done()),
            });
          };
          return (
            <Card className="flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{tr.currentPlan}</p>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-2xl font-bold">
                  {plan.name}
                  {sub.status === "cancelling" && <Badge tone="warn">{tr.ends(formatDate(sub.renewsAt))}</Badge>}
                  {sub.status === "paused" && (
                    <Badge tone="neutral">
                      <PauseCircle className="size-3" aria-hidden />{" "}
                      {sub.pause?.startsAt ? tr.pausesOn(formatDate(sub.pause.startsAt)) : sub.pause?.until ? tr.pausedUntil(formatDate(sub.pause.until)) : tr.paused}
                    </Badge>
                  )}
                  {sub.status === "past_due" && <Badge tone="warn">{tr.pastDueBadge}</Badge>}
                  {sub.scheduledChange && <Badge tone="neutral">{tr.switches(plans.find((p) => p.id === sub.scheduledChange!.plan)!.name, formatDate(sub.scheduledChange.at))}</Badge>}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {price === 0 ? tr.free : tr.perCycle(formatCurrency(price, currency), sub.cycle === "annual")}
                  {sub.status === "active" && price > 0 && tr.renews(formatDate(sub.renewsAt))}
                  {sub.status === "active" && sub.renewalPaid && tr.renewalPaid}
                  {pauseStarted && sub.pause!.until && tr.pausedNote(plans.find((p) => p.id === sub.pause!.plan)!.name, formatDate(sub.pause!.until))}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button onClick={openChange}>{tr.changePlan}</Button>
                {sub.scheduledChange && (
                  <Button variant="secondary" onClick={() => billingService.changePlan(sub.plan, sub.cycle, sub.currency).then(() => (refresh(), toast.success(tr.keptPlan(plan.name))))}>
                    {tr.keepPlan(plan.name)}
                  </Button>
                )}
                {sub.status === "past_due" ? null : sub.status === "active" ? (
                  plan.id !== "free" && <Button variant="secondary" onClick={() => setCancelling(true)}>{tr.cancel}</Button>
                ) : (
                  <Button variant={pauseStarted ? "default" : "secondary"} onClick={resume}>
                    {sub.status === "paused" ? tr.resume : tr.keep}
                  </Button>
                )}
              </div>
            </Card>
          );
        })()
      )}

      {sub?.status === "past_due" &&
        (() => {
          const plan = plans.find((p) => p.id === sub.plan)!;
          const due = planPrice(plan, sub.cycle);
          return (
            <div role="alert" className="flex flex-col gap-3 rounded-card border border-severity-high/40 bg-severity-high/5 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm">{tr.pastDue(plan.name, formatDate(sub.graceUntil ?? sub.renewsAt))}</p>
              <Button onClick={() => openCheckout({ item: tr.renewalItem(plan.name), price: due, purchase: { kind: "renewal" }, onPaid: () => (refresh(), toast.success(tr.renewed)) })}>
                {tr.payRenewal(formatCurrency(due[sub.currency], sub.currency))}
              </Button>
            </div>
          );
        })()}
      <UsageCard onUpgrade={openChange} />
      <SpendControlsCard />
      <AddOnsCard />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <InvoicesCard />
        <AutoRenewCard sub={sub} />
      </div>
      <BillingDetailsForm />

      {sub && <ChangePlanDialog open={changing} onOpenChange={setChanging} current={sub} />}
      {sub && <CancelDialog open={cancelling} onOpenChange={setCancelling} current={sub} />}
    </div>
  );
}
