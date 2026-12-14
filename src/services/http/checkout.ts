import { api, ApiError } from "@/lib/api-client";
import type { CheckoutOrder } from "@/types";
import type { CheckoutService } from "../checkout.service";

export type RazorpayResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type RazorpayCtor = new (options: Record<string, unknown>) => { open(): void; on(event: string, cb: (r: { error?: { description?: string } }) => void): void };

let razorpayScript: Promise<RazorpayCtor> | undefined;
/** Razorpay's Checkout script, loaded only when someone pays in INR. */
export function loadRazorpay(): Promise<RazorpayCtor> {
  const w = window as unknown as { Razorpay?: RazorpayCtor };
  if (w.Razorpay) return Promise.resolve(w.Razorpay);
  razorpayScript ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => (w.Razorpay ? resolve(w.Razorpay) : reject(new Error("Razorpay did not load.")));
    s.onerror = () => {
      razorpayScript = undefined;
      reject(new ApiError(0, "network", "Could not load Razorpay. Check your connection, or turn off blockers for this page."));
    };
    document.head.append(s);
  });
  return razorpayScript;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Payments go through the server: it prices the order, the gateway takes the money, the server checks it. */
export const httpCheckoutService: CheckoutService = {
  async createOrder({ purchase, currency }) {
    if (!purchase) throw new ApiError(400, "bad_request", "Nothing to pay for.");
    return api.post<CheckoutOrder>("/billing/orders", purchase.kind === "renewal" ? purchase : { ...purchase, currency });
  },

  /** The mock gateway (backend PAYMENTS_PROVIDER=mock) still uses the app's own form. */
  async confirmPayment(orderId, method, details) {
    const o = await api.post<CheckoutOrder>(`/billing/orders/${encodeURIComponent(orderId)}/confirm`, { method, ...(details.upiId ? { upiId: details.upiId } : {}) });
    return { paymentId: o.id };
  },

  /** Razorpay: its window takes the payment, then the server checks the signature. Stripe: off to its hosted page. */
  async payWithGateway(order) {
    const c = order.checkout;
    if (c?.kind === "stripe") {
      window.location.assign(c.url);
      return new Promise<CheckoutOrder>(() => undefined);
    }
    if (c?.kind !== "razorpay") throw new ApiError(400, "bad_request", "This order is paid with the form.");
    const Razorpay = await loadRazorpay();
    const response = await new Promise<RazorpayResponse>((resolve, reject) => {
      const rz = new Razorpay({
        key: c.keyId,
        order_id: c.orderId,
        amount: c.amount,
        currency: c.currency,
        name: c.name,
        description: c.description,
        prefill: c.prefill,
        theme: { color: "#7c5cff" },
        handler: resolve,
        modal: { ondismiss: () => reject(new DOMException("Closed", "AbortError")) },
      });
      rz.on("payment.failed", (r) => reject(new ApiError(402, "payment_failed", r.error?.description ?? "The payment failed. No money was taken.")));
      rz.open();
    });
    return api.post<CheckoutOrder>(`/billing/orders/${encodeURIComponent(order.id)}/confirm`, { ...response });
  },

  /**
   * Back from Stripe (or a Razorpay payment still settling): ask the server, which asks the gateway,
   * and wait a little for the webhook if it is not confirmed yet.
   */
  async waitForPayment(orderId) {
    let o = await api.post<CheckoutOrder>(`/billing/orders/${encodeURIComponent(orderId)}/confirm`);
    for (let i = 0; i < 10 && o.status === "created"; i++) {
      await sleep(2000);
      o = await api.get<CheckoutOrder>(`/billing/orders/${encodeURIComponent(orderId)}`);
    }
    return o;
  },
};
