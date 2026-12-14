import { gstFor } from "./checkout.service";
import { accountDb } from "@/mocks/account/db";
import { db } from "@/mocks/db";
import { mockQuery, mockResponse, newId, readForcedState } from "@/mocks/latency";
import { plans, planPrice } from "@/config/plans";
import type { Autopay, BillingCycle, BillingDetails, Currency, Invoice, PlanId, SavedMethod, SpendControls, Subscription, Usage } from "@/types";
import { USE_MOCKS } from "@/lib/api-client";
import { httpBillingService } from "./http/billing";

/** RBI and UPI AutoPay rules: saved cards and mandates are charged without approval only up to ₹15,000. */
export const MANDATE_LIMIT_INR = 15_000;

/** Limits per plan (placeholders, kept next to prices in config/plans.ts for display). */
export const planLimits: Record<PlanId, { credits: number; scans: number | "unlimited"; aiFixes: number; projects: number; seats: number }> = {
  free: { credits: 10, scans: 1, aiFixes: 0, projects: 1, seats: 1 },
  starter: { credits: 50, scans: 3, aiFixes: 1, projects: 3, seats: 1 },
  pro: { credits: 200, scans: "unlimited", aiFixes: 5, projects: 10, seats: 3 },
  agency: { credits: 800, scans: "unlimited", aiFixes: 20, projects: 25, seats: 5 },
};

export interface UsageWithSeats extends Usage {
  seats: { used: number; total: number };
  /** Workspace monthly credit cap, if one is set. */
  creditCap: number | null;
}

/** Contract for /usage, /invoices and plan changes. */
export interface BillingService {
  getUsage(): Promise<UsageWithSeats>;
  getSubscription(): Promise<Subscription>;
  changePlan(plan: PlanId, cycle: BillingCycle, currency: Currency): Promise<Subscription>;
  cancel(reason: string, detail?: string): Promise<Subscription>;
  pause(): Promise<Subscription>;
  resume(): Promise<Subscription>;
  listInvoices(): Promise<Invoice[]>;
  /** Saves the invoice PDF (API mode). Resolves false in mock mode, where there is no file. */
  downloadInvoice(invoice: Invoice): Promise<boolean>;
  /** Automatic renewal: the saved method and what it charges next. */
  getAutopay(): Promise<Autopay>;
  /**
   * Saves a card or UPI AutoPay mandate. API mode: Razorpay's window (₹1 authorisation) or Stripe's page
   * (a redirect; it comes back to /app/billing?autopay=…). `upiId` is for the mock form only.
   */
  saveAutopay(kind: "card" | "upi", opts?: { upiId?: string }): Promise<SavedMethod>;
  /** Back from Stripe's page: confirm the saved card with the server. */
  confirmAutopay?(id: string): Promise<SavedMethod>;
  removeAutopay(): Promise<void>;
  getBillingDetails(): Promise<BillingDetails>;
  saveBillingDetails(details: BillingDetails): Promise<BillingDetails>;
  /** Called after a successful checkout for an add-on. */
  addOn(kind: "ai_fixes" | "credits", amount: number, invoice: { amount: number; currency: Currency }): Promise<void>;
  /** Charge builder credits (the one balance shown in the top bar, billing and the builder).
   *  Returns the percent used when this charge crosses the alert level. */
  spendCredits(amount: number): Promise<{ alertCrossed: number | null }>;
  getSpendControls(): Promise<SpendControls>;
  saveSpendControls(c: SpendControls): Promise<SpendControls>;
  /** Dev switch helper: push credit usage to 85% or back. */
  simulateLowCredits(on: boolean): void;
}

function usage(): UsageWithSeats {
  const a = accountDb.read();
  const limits = planLimits[a.subscription.plan];
  return {
    credits: { used: a.usage.credits, total: a.usage.creditsTotal },
    scans: { used: a.usage.scans, total: limits.scans },
    aiFixes: { used: a.usage.aiFixesUsed, total: a.usage.aiFixesTotal },
    projects: { used: db.read().projects.length, total: limits.projects },
    seats: { used: a.members.length, total: limits.seats },
    creditCap: a.spendControls.monthlyCap,
    resetsAt: a.subscription.renewsAt,
  };
}

const invoice = (amount: number, currency: Currency): Invoice => ({
  id: newId("inv"),
  number: `SR-2026-${String(Math.floor(400 + Math.random() * 500)).padStart(4, "0")}`,
  date: new Date().toISOString(),
  amount,
  currency,
  status: "paid",
});

const mockBillingService: BillingService = {
  getUsage: () => mockQuery(usage(), { ...usage(), credits: { used: 0, total: usage().credits.total } }),
  getSubscription: () => mockQuery(accountDb.read().subscription, accountDb.read().subscription),

  async changePlan(plan, cycle, currency) {
    const p = plans.find((x) => x.id === plan)!;
    const cur = accountDb.read().subscription;
    const curPlan = plans.find((x) => x.id === cur.plan)!;
    // Same rules as the server: a cheaper plan (or annual to monthly) waits for the renewal; picking the current plan calls it off.
    if (cur.plan === plan && cur.cycle === cycle && cur.scheduledChange) {
      accountDb.write((d) => (d.subscription = { ...d.subscription, scheduledChange: undefined }));
      return mockResponse(accountDb.read().subscription);
    }
    const down = cur.plan !== "free" && cur.currency === currency && (p.monthly[currency] < curPlan.monthly[currency] || (p.id === cur.plan && cur.cycle === "annual" && cycle === "monthly"));
    if (down && cur.status !== "past_due") {
      accountDb.write((d) => (d.subscription = { ...d.subscription, status: "active", cancelReason: undefined, scheduledChange: { plan, cycle, at: d.subscription.renewsAt } }));
      return mockResponse(accountDb.read().subscription);
    }
    accountDb.write((d) => {
      const limits = planLimits[plan];
      // Extra AI fixes bought as add-ons carry over to the new plan.
      const extraFixes = Math.max(0, d.usage.aiFixesTotal - planLimits[d.subscription.plan].aiFixes);
      d.subscription = { ...d.subscription, plan, cycle, currency, status: "active", cancelReason: undefined, scheduledChange: undefined };
      d.usage.creditsTotal = limits.credits;
      d.usage.aiFixesTotal = limits.aiFixes + extraFixes;
      if (p.monthly[currency] > 0) d.invoices.unshift(invoice(planPrice(p, cycle)[currency], currency));
    });
    db.write((d) => (d.user.plan = plan));
    return mockResponse(accountDb.read().subscription);
  },
  async cancel(reason) {
    accountDb.write((d) => Object.assign(d.subscription, { status: "cancelling", cancelReason: reason, scheduledChange: undefined }));
    return mockResponse(accountDb.read().subscription);
  },
  async pause() {
    // The pause starts when the paid period ends; until then the plan works as usual.
    accountDb.write((d) => Object.assign(d.subscription, { status: "paused", pause: { startsAt: d.subscription.renewsAt, until: null, plan: d.subscription.plan, cycle: d.subscription.cycle } }));
    return mockResponse(accountDb.read().subscription);
  },
  async resume() {
    accountDb.write((d) => Object.assign(d.subscription, { status: "active", cancelReason: undefined, pause: undefined }));
    return mockResponse(accountDb.read().subscription);
  },
  listInvoices: () => mockQuery(accountDb.read().invoices, []),
  downloadInvoice: async () => (await mockResponse(null), false),
  async getAutopay() {
    const a = accountDb.read();
    const sub = a.subscription;
    const price = sub.plan === "free" ? 0 : planPrice(plans.find((p) => p.id === (sub.scheduledChange?.plan ?? sub.plan))!, sub.scheduledChange?.cycle ?? sub.cycle)[sub.currency];
    const total = price + gstFor(price, sub.currency);
    const overLimit = sub.currency === "INR" && total > MANDATE_LIMIT_INR;
    const m = a.autopay;
    return mockQuery<Autopay>({
      method: m,
      limit: { INR: MANDATE_LIMIT_INR },
      ...(m && m.currency !== sub.currency ? { unavailable: "other_currency" as const } : overLimit ? { unavailable: "over_limit" as const } : {}),
      ...(m?.status === "active" && price > 0 && !overLimit && m.currency === sub.currency && sub.status === "active" ? { nextCharge: { at: sub.renewsAt, amount: total, currency: sub.currency } } : {}),
    }, { method: null, limit: { INR: MANDATE_LIMIT_INR } });
  },
  async saveAutopay(kind, opts) {
    await mockResponse(null);
    if (readForcedState() === "error" || opts?.upiId === "fail@upi") throw new Error("The bank did not approve the mandate.");
    const currency = accountDb.read().subscription.currency;
    const m: SavedMethod = { id: newId("pm"), kind, label: kind === "upi" ? `UPI AutoPay (${opts?.upiId ?? "you@upi"})` : "Visa •••• 4242", status: "active", provider: currency === "INR" ? "Razorpay" : "Stripe", currency, since: new Date().toISOString() };
    accountDb.write((d) => (d.autopay = m));
    return structuredClone(m);
  },
  async removeAutopay() {
    await mockResponse(null);
    accountDb.write((d) => (d.autopay = null));
  },
  getBillingDetails: () => mockQuery(accountDb.read().billingDetails, accountDb.read().billingDetails),
  async saveBillingDetails(details) {
    accountDb.write((d) => (d.billingDetails = details));
    return mockResponse(details);
  },
  async addOn(kind, amount, inv) {
    accountDb.write((d) => {
      if (kind === "ai_fixes") d.usage.aiFixesTotal += amount;
      else d.usage.creditsTotal += amount;
      d.invoices.unshift(invoice(inv.amount, inv.currency));
    });
    await mockResponse(null);
  },
  async spendCredits(amount) {
    const before = accountDb.read();
    const limit = Math.min(before.usage.creditsTotal, before.spendControls.monthlyCap ?? Infinity);
    const pct = (used: number) => Math.round((used / limit) * 100);
    const from = pct(before.usage.credits);
    accountDb.write((d) => (d.usage.credits = Math.min(limit, d.usage.credits + amount)));
    const to = pct(accountDb.read().usage.credits);
    const at = before.spendControls.alertAt;
    return { alertCrossed: at !== null && from < at && to >= at ? to : null };
  },
  getSpendControls: () => mockQuery(accountDb.read().spendControls, accountDb.read().spendControls),
  async saveSpendControls(c) {
    await mockResponse(null);
    accountDb.write((d) => (d.spendControls = c));
    return structuredClone(c);
  },
  simulateLowCredits(on) {
    accountDb.write((d) => (d.usage.credits = on ? Math.ceil(d.usage.creditsTotal * 0.85) : 58));
  },
};

export const billingService: BillingService = USE_MOCKS ? mockBillingService : httpBillingService;
