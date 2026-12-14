import { GST_PERCENT } from "@/config/sales";
import { fakeLatency, newId, readForcedState } from "@/mocks/latency";
import type { CheckoutOrder, Currency, Purchase } from "@/types";
import { USE_MOCKS } from "@/lib/api-client";
import { httpCheckoutService } from "./http/checkout";

export type PayMethod = "upi" | "card" | "netbanking";

/** GST on INR payments at VITE_GST_PERCENT (0 while not GST-registered); none for USD. Mirrors the backend. */
export const gstFor = (amount: number, currency: Currency) => (currency === "INR" ? Math.round((amount * GST_PERCENT) / 100) : 0);

/**
 * Contract for /billing/orders and /billing/confirm. The real implementation
 * opens Razorpay Checkout (INR) or Stripe Checkout (USD); card fields are never
 * rendered by this app.
 */
export interface CheckoutService {
  /** `purchase` is what the server prices (API mode); item and amount are for the mock's display. */
  createOrder(input: { item: string; amount: number; currency: Currency; purchase?: Purchase }): Promise<CheckoutOrder>;
  confirmPayment(orderId: string, method: PayMethod, details: { upiId?: string; bank?: string }): Promise<{ paymentId: string }>;
  /** API mode: pay in Razorpay's window or on Stripe's page. Resolves with the server's view of the order. */
  payWithGateway?(order: CheckoutOrder): Promise<CheckoutOrder>;
  /** API mode: after coming back from Stripe, wait for the server to confirm. */
  waitForPayment?(orderId: string): Promise<CheckoutOrder>;
}

const mockCheckoutService: CheckoutService = {
  async createOrder({ item, amount, currency }) {
    await fakeLatency(300, 600);
    const gst = gstFor(amount, currency);
    return { id: newId("order"), item, currency, amount, gst, total: amount + gst, provider: currency === "INR" ? "Razorpay" : "Stripe" };
  },
  async confirmPayment(_orderId, method, details) {
    await fakeLatency(1200, 1800);
    // Mock rules: a forced error or the UPI id "fail@upi" declines the payment.
    if (readForcedState() === "error" || (method === "upi" && details.upiId === "fail@upi")) {
      throw new Error("The payment was declined by the bank. No money was taken.");
    }
    return { paymentId: newId("pay") };
  },
};

export const checkoutService: CheckoutService = USE_MOCKS ? mockCheckoutService : httpCheckoutService;
