import { GST_PERCENT, gstRegistered } from "@/config/sales";
import { useEffect, useState } from "react";
import { create } from "zustand";
import { useNavigate } from "react-router-dom";
import { AlertOctagon, CheckCircle2, CreditCard, Landmark, Loader2, Lock, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogDescription, DialogTitle, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlays";
import { checkoutService, type PayMethod } from "@/services";
import { isEnabled } from "@/config/flags";
import { usePreferences } from "@/hooks/use-preferences";
import { formatCurrency } from "@/lib/currency";
import { trackEvent } from "@/lib/analytics";
import type { CheckoutOrder, Money, Purchase } from "@/types";
import { USE_MOCKS } from "@/lib/api-client";
import { toast } from "@/lib/toast";
import { useRefreshBilling } from "./queries";
import { useStrings } from "@/i18n";

interface CheckoutRequest {
  item: string;
  price: Money;
  /** What the server prices and fulfils (API mode). */
  purchase?: Purchase;
  /**
   * Runs after a successful payment. `serverFulfilled` is true when the server already applied the
   * purchase (API mode), so the caller only refreshes; in mock mode the caller applies it.
   */
  onPaid: (order: CheckoutOrder, serverFulfilled: boolean) => unknown;
}

export const useCheckout = create<{ request: CheckoutRequest | null; open: (r: CheckoutRequest) => void; close: () => void }>((set) => ({
  request: null,
  open: (request) => set({ request }),
  close: () => set({ request: null }),
}));

const UPI_RE = /^[\w.-]{2,}@[a-z]{2,}$/i;
const banks = ["HDFC Bank", "ICICI Bank", "State Bank of India", "Axis Bank", "Kotak Mahindra Bank"];

type Phase = "form" | "processing" | "success" | "failed";

/** Stripe sends people back to /app/billing/checkout?order=…&session_id=… (or &cancelled=1). */
function readStripeReturn() {
  const q = new URLSearchParams(window.location.search);
  const order = q.get("order");
  if (USE_MOCKS || !order || !/^ord_[\w-]+$/.test(order)) return null;
  return { order, cancelled: q.get("cancelled") === "1" };
}

/**
 * Checkout. In mock mode it collects no real details. In API mode the server prices the order and
 * Razorpay (INR) or Stripe (USD) take the payment in their own window or page.
 */
export function CheckoutDialog() {
  const tr = useStrings().billingFlow.checkout;
  const { request, close } = useCheckout();
  const refresh = useRefreshBilling();
  const [returning, setReturning] = useState(readStripeReturn);
  const currency = usePreferences((s) => s.currency);
  const navigate = useNavigate();
  const [order, setOrder] = useState<CheckoutOrder | null>(null);
  const [method, setMethod] = useState<PayMethod>("upi");
  const [upi, setUpi] = useState("");
  const [bank, setBank] = useState(banks[0]);
  const [phase, setPhase] = useState<Phase>("form");
  const [error, setError] = useState("");
  const [coupon, setCoupon] = useState("");

  useEffect(() => {
    if (!request) return;
    setPhase("form");
    setOrder(null);
    setMethod(currency === "INR" ? "upi" : "card");
    setUpi("");
    checkoutService
      .createOrder({ item: request.item, amount: request.price[currency], currency, ...(request.purchase ? { purchase: request.purchase } : {}) })
      .then(setOrder)
      .catch((e) => {
        setError(e instanceof Error ? e.message : tr.failedBody);
        setPhase("failed");
        setOrder({ id: "", item: request.item, currency, amount: 0, gst: 0, total: 0, provider: currency === "INR" ? "Razorpay" : "Stripe" });
      });
  }, [request, currency, tr.failedBody]);

  // Back from Stripe: confirm with the server, then show the result.
  useEffect(() => {
    if (!returning) return;
    navigate("/app/billing", { replace: true });
    if (returning.cancelled) {
      toast.info(tr.cancelledToast);
      setReturning(null);
      return;
    }
    setPhase("processing");
    checkoutService.waitForPayment!(returning.order)
      .then((o) => {
        setOrder(o);
        if (o.status === "paid") {
          refresh();
          trackEvent("checkout_success", { item: o.item, method: "stripe" });
          setPhase("success");
        } else {
          setError(o.failureReason ?? tr.notConfirmed);
          setPhase("failed");
        }
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : tr.notConfirmed);
        setPhase("failed");
      });
  }, [returning, refresh, navigate, tr.cancelledToast, tr.notConfirmed]);

  const gateway = !!order?.checkout && order.checkout.kind !== "mock";
  const upiValid = UPI_RE.test(upi.trim());
  const canPay = !!order && (gateway || (method === "upi" ? upiValid : method === "netbanking"));

  const finish = async (paid: CheckoutOrder, serverFulfilled: boolean) => {
    if (!request) return;
    setOrder(paid);
    await request.onPaid(paid, serverFulfilled);
    trackEvent("checkout_success", { item: request.item, method: gateway ? paid.provider : method });
    setPhase("success");
  };

  const pay = async () => {
    if (!order || !request) return;
    setPhase("processing");
    try {
      if (gateway) {
        let paid = await checkoutService.payWithGateway!(order);
        if (paid.status !== "paid") paid = await checkoutService.waitForPayment!(order.id);
        if (paid.status !== "paid") throw new Error(paid.failureReason ?? tr.notConfirmed);
        await finish(paid, true);
      } else {
        await checkoutService.confirmPayment(order.id, method, { upiId: upi.trim(), bank });
        await finish(order, !USE_MOCKS);
      }
    } catch (e) {
      // Closing Razorpay's window is not a failure: back to the summary.
      if (e instanceof DOMException && e.name === "AbortError") return setPhase("form");
      setError(e instanceof Error ? e.message : tr.failedBody);
      setPhase("failed");
    }
  };

  const closeAll = () => (setReturning(null), close());

  return (
    <Dialog open={!!request || !!returning} onOpenChange={(o) => !o && phase !== "processing" && closeAll()}>
      <DialogContent className="max-w-lg">
        <DialogTitle>{gateway || returning ? tr.realTitle : tr.title}</DialogTitle>
        <DialogDescription className="mt-1">
          {returning && !order ? tr.confirming : order ? (gateway ? tr.realPaying(order.provider) : `${tr.paying(order.provider)} ${tr.failHint}`) : tr.preparing}
        </DialogDescription>

        {!order || (phase === "processing" && returning) ? (
          <div className="flex justify-center py-10"><Loader2 className="size-6 animate-spin text-primary" aria-label={tr.loading} /></div>
        ) : phase === "success" ? (
          <div className="mt-6 space-y-4 text-center" role="status">
            <CheckCircle2 className="mx-auto size-12 text-severity-pass" aria-hidden />
            <p className="text-lg font-semibold">{tr.success}</p>
            <dl className="divide-y rounded-input border text-left text-sm">
              <div className="flex justify-between p-3"><dt className="text-muted-foreground">{tr.item}</dt><dd>{order.item}</dd></div>
              <div className="flex justify-between p-3"><dt className="text-muted-foreground">{tr.paid}</dt><dd className="font-semibold">{formatCurrency(order.total, order.currency)}</dd></div>
              <div className="flex justify-between p-3"><dt className="text-muted-foreground">{tr.receipt}</dt><dd className="font-mono text-xs">{order.id}</dd></div>
            </dl>
            <div className="flex justify-center gap-2">
              <Button variant="secondary" onClick={closeAll}>{tr.close}</Button>
              <Button onClick={() => (closeAll(), navigate("/app"))}>{tr.dashboard}</Button>
            </div>
          </div>
        ) : phase === "failed" ? (
          <div className="mt-6 space-y-4 text-center" role="alert">
            <AlertOctagon className="mx-auto size-12 text-severity-critical" aria-hidden />
            <p className="text-lg font-semibold">{tr.failed}</p>
            <p className="text-sm text-muted-foreground">{error}</p>
            <div className="flex justify-center gap-2">
              <Button variant="secondary" onClick={closeAll}>{tr.cancel}</Button>
              {request && order?.id && <Button onClick={() => setPhase("form")}>{tr.retry}</Button>}
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <dl className="divide-y rounded-input border text-sm">
              <div className="flex justify-between p-3"><dt className="text-muted-foreground">{order.item}</dt><dd>{formatCurrency(order.amount, order.currency)}</dd></div>
              {(order.gst > 0 || (order.currency === "INR" && gstRegistered)) && (
                <div className="flex justify-between p-3"><dt className="text-muted-foreground">{order.currency === "INR" ? (gateway ? tr.realGst(GST_PERCENT) : tr.gst(GST_PERCENT)) : tr.tax}</dt><dd>{order.gst ? formatCurrency(order.gst, order.currency) : tr.none}</dd></div>
              )}
              <div className="flex justify-between p-3 font-semibold"><dt>{tr.total}</dt><dd>{formatCurrency(order.total, order.currency)}</dd></div>
            </dl>
            {isEnabled("coupons") && (
              <Field id="coupon" label={tr.coupon}>
                <Input id="coupon" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} />
              </Field>
            )}
            {gateway ? (
              <p className="flex gap-2 rounded-input border bg-surface p-3 text-sm text-muted-foreground"><Lock className="mt-0.5 size-4 shrink-0" aria-hidden /> {tr.gatewayNote(order.provider)}</p>
            ) : (
            <Tabs value={method} onValueChange={(v) => setMethod(v as PayMethod)}>
              <TabsList aria-label={tr.method} className="w-full">
                <TabsTrigger value="upi" className="flex-1"><Smartphone className="size-4" aria-hidden /> {tr.upi}</TabsTrigger>
                <TabsTrigger value="card" className="flex-1"><CreditCard className="size-4" aria-hidden /> {tr.cards}</TabsTrigger>
                <TabsTrigger value="netbanking" className="flex-1"><Landmark className="size-4" aria-hidden /> {tr.netbanking}</TabsTrigger>
              </TabsList>
              <TabsContent value="upi" className="mt-4">
                <Field id="upi-id" label={tr.upiId} hint={tr.upiHint} error={upi && !upiValid ? tr.upiError : undefined}>
                  <Input id="upi-id" value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="name@upi" autoComplete="off" />
                </Field>
              </TabsContent>
              <TabsContent value="card" className="mt-4">
                <fieldset disabled className="space-y-3 rounded-input border border-dashed p-4 opacity-60" aria-describedby="card-note">
                  <legend className="sr-only">{tr.cardLegend}</legend>
                  <Input placeholder={tr.cardNumber} aria-label={tr.cardNumberLabel} />
                  <div className="grid grid-cols-2 gap-3">
                    <Input placeholder="MM / YY" aria-label={tr.expiryLabel} />
                    <Input placeholder="CVC" aria-label={tr.cvcLabel} />
                  </div>
                </fieldset>
                <p id="card-note" className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Lock className="size-3.5" aria-hidden /> {tr.cardNote}
                </p>
              </TabsContent>
              <TabsContent value="netbanking" className="mt-4">
                <Field id="bank" label={tr.bank}>
                  <Select id="bank" value={bank} onChange={(e) => setBank(e.target.value)}>{banks.map((b) => <option key={b}>{b}</option>)}</Select>
                </Field>
              </TabsContent>
            </Tabs>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={closeAll} disabled={phase === "processing"}>{tr.cancel}</Button>
              <Button onClick={pay} disabled={!canPay} loading={phase === "processing"}>
                {phase === "processing" ? tr.processing : gateway ? tr.realPay(formatCurrency(order.total, order.currency), order.provider) : tr.pay(formatCurrency(order.total, order.currency))}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
