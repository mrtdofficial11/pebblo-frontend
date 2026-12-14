import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CreditCard, RefreshCw, Smartphone } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Badge, Card, Field, Input, Skeleton } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogDescription, DialogTitle, Segmented } from "@/components/ui/overlays";
import { billingService } from "@/services";
import { USE_MOCKS } from "@/lib/api-client";
import { formatCurrency } from "@/lib/currency";
import { formatDate } from "@/lib/date";
import { useStrings } from "@/i18n";
import type { Subscription } from "@/types";
import { useAutopay, useRefreshBilling } from "./queries";

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Stripe sends people back to /app/billing?autopay=pm_…&session_id=… (or &cancelled=1). */
function readStripeReturn() {
  const q = new URLSearchParams(window.location.search);
  const id = q.get("autopay");
  if (USE_MOCKS || !id || !/^pm_[\w-]+$/.test(id)) return null;
  return { id, cancelled: q.get("cancelled") === "1" };
}

/** Automatic renewal: the saved card or UPI AutoPay mandate that pays renewals, and what it charges next. */
export function AutoRenewCard({ sub }: { sub: Subscription | undefined }) {
  const tr = useStrings().billingApp.autopay;
  const { data, isLoading, isError } = useAutopay();
  const refresh = useRefreshBilling();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const handledReturn = useRef(false);

  // Back from Stripe's page.
  useEffect(() => {
    const back = readStripeReturn();
    if (!back || handledReturn.current) return;
    handledReturn.current = true;
    navigate("/app/billing", { replace: true });
    if (back.cancelled) return void toast.info(tr.stripeCancelled);
    const id = toast.loading(tr.stripeBack);
    billingService.confirmAutopay!(back.id)
      .then((m) => toast.success(m.status === "active" ? tr.turnedOn : tr.pendingBody, { id }))
      .catch((e) => toast.error(errorText(e), { id }))
      .finally(refresh);
  }, [navigate, refresh, tr]);

  // Admins and owners see it; others get a 403 and nothing is shown.
  if (isError) return null;

  const m = data?.method;
  const active = m?.status === "active";
  const pending = m?.status === "pending";
  const paidPlan = !!sub && sub.plan !== "free";
  const limit = formatCurrency(data?.limit.INR ?? 15000, "INR");

  const turnOff = async () => {
    if (!window.confirm(tr.confirmOff)) return;
    setRemoving(true);
    try {
      await billingService.removeAutopay();
      refresh();
      toast.success(tr.turnedOff);
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setRemoving(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold"><RefreshCw className="size-4 text-muted-foreground" aria-hidden /> {tr.title}</h2>
        {data && <Badge tone={active ? "pass" : pending ? "warn" : "neutral"}>{active ? tr.on : pending ? tr.waiting : tr.off}</Badge>}
      </div>
      {isLoading || !data ? (
        <Skeleton className="mt-3 h-16" />
      ) : (
        <div className="mt-3 space-y-2 text-sm">
          {m && (active || pending) && (
            <p className="flex items-center gap-2 font-medium">
              {m.kind === "upi" ? <Smartphone className="size-4 text-muted-foreground" aria-hidden /> : <CreditCard className="size-4 text-muted-foreground" aria-hidden />}
              {m.label} <span className="font-normal text-muted-foreground">· {m.provider}</span>
            </p>
          )}
          {!paidPlan ? (
            <p className="text-muted-foreground">{tr.freeBody}</p>
          ) : data.unavailable === "over_limit" ? (
            <p className="text-muted-foreground">{tr.overLimit(limit)}</p>
          ) : data.unavailable === "other_currency" ? (
            <p className="text-muted-foreground">{tr.otherCurrency}</p>
          ) : pending ? (
            <p className="text-muted-foreground">{tr.pendingBody}</p>
          ) : active ? (
            <p className="text-muted-foreground">
              {sub?.renewalPaid ? tr.paidAhead : data.nextCharge ? tr.next(formatCurrency(data.nextCharge.amount, data.nextCharge.currency), formatDate(data.nextCharge.at)) : null}
            </p>
          ) : (
            <p className="text-muted-foreground">{tr.offBody}</p>
          )}
          {m?.status === "failed" && m.failureReason && <p className="text-severity-critical">{tr.failedSetup(m.failureReason)}</p>}
          {data.lastCharge?.status === "failed" && sub?.status === "past_due" && <p role="alert" className="text-severity-critical">{tr.lastFailed(data.lastCharge.reason ?? "")}</p>}
          {data.lastCharge?.status === "created" && <p className="text-muted-foreground">{tr.lastPending}</p>}
        </div>
      )}
      {data && paidPlan && data.unavailable !== "over_limit" && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" variant={active ? "secondary" : "default"} onClick={() => setOpen(true)}>{active || pending ? tr.change : tr.turnOn}</Button>
          {(active || pending) && <Button size="sm" variant="ghost" onClick={turnOff} loading={removing}>{tr.turnOff}</Button>}
        </div>
      )}
      {sub && <SetupDialog open={open} onOpenChange={setOpen} currency={sub.currency} />}
    </Card>
  );
}

function SetupDialog({ open, onOpenChange, currency }: { open: boolean; onOpenChange: (o: boolean) => void; currency: Subscription["currency"] }) {
  const tr = useStrings().billingApp.autopay;
  const refresh = useRefreshBilling();
  const [kind, setKind] = useState<"upi" | "card">(currency === "INR" ? "upi" : "card");
  const [upiId, setUpiId] = useState("");
  const [busy, setBusy] = useState(false);
  const provider = currency === "INR" ? "Razorpay" : "Stripe";

  useEffect(() => {
    if (open) setKind(currency === "INR" ? "upi" : "card");
  }, [open, currency]);

  const save = async () => {
    setBusy(true);
    try {
      const m = await billingService.saveAutopay(kind, USE_MOCKS && kind === "upi" ? { upiId: upiId.trim() || "you@upi" } : undefined);
      refresh();
      onOpenChange(false);
      toast.success(m.status === "active" ? tr.turnedOn : tr.pendingBody);
    } catch (e) {
      // Closing Razorpay's window is not an error.
      if (!(e instanceof DOMException && e.name === "AbortError")) toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="max-w-md">
        <DialogTitle>{tr.dialogTitle}</DialogTitle>
        <DialogDescription className="mt-1">{tr.dialogBody(provider)}</DialogDescription>
        <div className="mt-5 space-y-4">
          {currency === "INR" && (
            <div className="space-y-2">
              <p className="text-sm font-medium">{tr.method}</p>
              <Segmented label={tr.method} value={kind} onChange={setKind} options={[{ value: "upi", label: tr.upi }, { value: "card", label: tr.card }]} />
            </div>
          )}
          {USE_MOCKS && kind === "upi" && (
            <Field id="autopay-upi" label={tr.upiId} hint={tr.upiHint}>
              <Input id="autopay-upi" value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="name@upi" autoComplete="off" />
            </Field>
          )}
          {currency === "INR" && <p className="text-xs text-muted-foreground">{tr.rupeeAuth}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={busy}>{tr.cancel}</Button>
            <Button onClick={save} loading={busy}>{tr.continue}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
