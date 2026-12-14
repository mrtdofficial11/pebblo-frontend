import { api, ApiError, API_URL } from "@/lib/api-client";
import { creditPacks } from "@/config/plans";
import type { Autopay, BillingDetails, CheckoutPayload, Invoice, SavedMethod, SpendControls, Subscription } from "@/types";
import { loadRazorpay, type RazorpayResponse } from "./checkout";
import type { BillingService, UsageWithSeats } from "../billing.service";

export const httpBillingService: BillingService = {
  getUsage: () => api.get<UsageWithSeats>("/billing/usage"),
  getSubscription: () => api.get<Subscription>("/billing/subscription"),
  changePlan: (plan, cycle, currency) => api.post<Subscription>("/billing/subscription/change", { plan, cycle, currency }),
  cancel: (reason, detail) => api.post<Subscription>("/billing/subscription/cancel", { reason, ...(detail ? { detail } : {}) }),
  pause: () => api.post<Subscription>("/billing/subscription/pause"),
  resume: () => api.post<Subscription>("/billing/subscription/resume"),
  listInvoices: () => api.get<Invoice[]>("/billing/invoices"),
  /** Fetched with the session cookie, then saved through a temporary link. */
  async downloadInvoice(inv) {
    const res = await fetch(`${API_URL}/billing/invoices/${encodeURIComponent(inv.id)}/pdf`, { credentials: "include" });
    if (!res.ok) throw new ApiError(res.status, "download_failed", "Could not download the invoice. Try again.");
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = `${inv.number.replace(/[^\w-]+/g, "-")}.pdf`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return true;
  },
  getAutopay: () => api.get<Autopay>("/billing/autopay"),
  /**
   * The server starts the setup. Razorpay: its window takes a ₹1 authorisation that registers the card or
   * UPI AutoPay mandate. Stripe: its page saves the card, then sends the browser back to Billing.
   */
  async saveAutopay(kind, opts) {
    const { id, checkout } = await api.post<{ id: string; checkout: CheckoutPayload }>("/billing/autopay", { kind });
    const confirm = (proof: Record<string, string>) => api.post<SavedMethod>(`/billing/autopay/${encodeURIComponent(id)}/confirm`, proof);
    if (checkout.kind === "mock") return confirm(opts?.upiId ? { upiId: opts.upiId } : {});
    if (checkout.kind === "stripe") {
      window.location.assign(checkout.url);
      return new Promise<SavedMethod>(() => undefined);
    }
    const Razorpay = await loadRazorpay();
    const response = await new Promise<RazorpayResponse>((resolve, reject) => {
      const rz = new Razorpay({
        key: checkout.keyId,
        order_id: checkout.orderId,
        customer_id: checkout.customerId,
        recurring: kind === "upi" ? "1" : true,
        amount: checkout.amount,
        currency: checkout.currency,
        name: checkout.name,
        description: checkout.description,
        prefill: checkout.prefill,
        ...(kind === "upi" ? { method: { upi: true, card: false, netbanking: false, wallet: false, emi: false, paylater: false } } : {}),
        theme: { color: "#7c5cff" },
        handler: resolve,
        modal: { ondismiss: () => reject(new DOMException("Closed", "AbortError")) },
      });
      rz.on("payment.failed", (r) => reject(new ApiError(402, "payment_failed", r.error?.description ?? "The mandate was not set up. Nothing was charged.")));
      rz.open();
    });
    return confirm({ ...response });
  },
  confirmAutopay: (id) => api.post<SavedMethod>(`/billing/autopay/${encodeURIComponent(id)}/confirm`, {}),
  removeAutopay: () => api.del<void>("/billing/autopay"),
  getBillingDetails: () => api.get<BillingDetails>("/billing/details"),
  saveBillingDetails: (d) => api.put<BillingDetails>("/billing/details", d),
  /** The server prices add-ons itself; the invoice amount from the checkout is not sent. */
  async addOn(kind, amount, invoice) {
    if (kind === "ai_fixes") return api.post<void>("/billing/add-ons", { kind, quantity: amount, currency: invoice.currency });
    const pack = creditPacks.find((p) => p.credits === amount);
    if (!pack) throw new ApiError(400, "bad_request", "That credit pack is not available.");
    return api.post<void>("/billing/add-ons", { kind, packId: pack.id, currency: invoice.currency });
  },
  /** The server charges builder credits itself when it runs an AI reply. */
  async spendCredits() {
    throw new ApiError(400, "bad_request", "Credits are charged by the server.");
  },
  getSpendControls: () => api.get<SpendControls>("/billing/spend-controls"),
  saveSpendControls: (c) => api.put<SpendControls>("/billing/spend-controls", c),
  /** Dev switch only; real usage cannot be faked. */
  simulateLowCredits: () => undefined,
};
