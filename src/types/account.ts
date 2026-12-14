import type { BillingCycle, Currency, PlanId } from "./index";

export interface Subscription {
  plan: PlanId;
  cycle: BillingCycle;
  currency: Currency;
  renewsAt: string;
  /** past_due: the period ended and the renewal is not paid yet; the plan keeps working until graceUntil. */
  status: "active" | "cancelling" | "paused" | "past_due";
  cancelReason?: string;
  graceUntil?: string;
  /** A downgrade that takes effect at the renewal (`at`); until then the current plan stays. */
  scheduledChange?: { plan: PlanId; cycle: BillingCycle; at: string };
  /** Automatic renewal already paid the renewal on renewsAt. */
  renewalPaid?: boolean;
  /**
   * With status "paused": the plan to resume. Before the pause starts (startsAt, the end of the paid period) the
   * plan works as usual; once started the workspace is on Free limits until resumed or until `until` (3 months).
   */
  pause?: { startsAt: string | null; until: string | null; plan: PlanId; cycle: BillingCycle };
}

/** A saved card or UPI AutoPay mandate (kept by Razorpay or Stripe) that pays renewals. */
export interface SavedMethod {
  id: string;
  kind: "card" | "upi";
  label: string;
  /** pending: approved, waiting for the bank to confirm the mandate. */
  status: "pending" | "active" | "failed" | "removed";
  provider: string;
  currency: Currency;
  failureReason?: string;
  since: string;
}

/** GET /billing/autopay */
export interface Autopay {
  method: SavedMethod | null;
  replacing?: SavedMethod;
  /** Why it cannot pay this plan's renewals: over the ₹15,000 limit, or saved in the other currency. */
  unavailable?: "over_limit" | "other_currency";
  limit: { INR: number };
  nextCharge?: { at: string; amount: number; currency: Currency };
  lastCharge?: { status: "created" | "paid" | "failed" | "expired"; at: string; total: number; currency: Currency; reason?: string };
}

export interface BillingDetails {
  name: string;
  company?: string;
  gstin?: string;
  /** Needed for businesses and buyers outside India; individuals in India give only their state. */
  address?: string;
  city?: string;
  postalCode?: string;
  /** Indian state, for the place of supply on GST invoices. */
  state?: string;
  country: string;
}

export type Role = "owner" | "admin" | "editor" | "viewer";

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: "active" | "invited";
  invitedAt?: string;
}

export interface Integration {
  id: "github" | "gitlab" | "slack" | "supabase" | "razorpay" | "stripe";
  name: string;
  connected: boolean;
  account?: string;
  scopes: string[];
  lastUsed?: string;
}

export interface EnvVar {
  id: string;
  projectId: string;
  key: string;
  value: string;
  updatedAt: string;
}

export type NotifyEvent = "scan_finished" | "rescan_drop" | "fix_pr" | "credits_low" | "product_news";
export type NotifyChannel = "inApp" | "email" | "whatsapp" | "slack";
export type NotificationPrefs = Record<NotifyEvent, Record<NotifyChannel, boolean>>;

export interface ActiveSession {
  id: string;
  device: string;
  location: string;
  lastActive: string;
  current?: boolean;
}

export interface LoginEvent {
  id: string;
  at: string;
  device: string;
  location: string;
  result: "success" | "failed";
}

export interface Appearance {
  density: "comfortable" | "compact";
  reducedMotion: boolean;
}

export interface Profile {
  name: string;
  email: string;
  emailVerified: boolean;
  avatar?: string;
  language: "en" | "hi";
  currency: Currency;
  timeZone: string;
}

export interface CheckoutOrder {
  id: string;
  item: string;
  currency: Currency;
  amount: number;
  gst: number;
  total: number;
  provider: "Razorpay" | "Stripe";
  /** Set by the server (API mode). */
  status?: "created" | "paid" | "failed" | "expired";
  failureReason?: string;
  /** How the browser pays (API mode): Razorpay's window, Stripe's hosted page, or the mock form. */
  checkout?: CheckoutPayload;
}

export type CheckoutPayload =
  | { kind: "razorpay"; keyId: string; orderId: string; amount: number; currency: "INR"; name: string; description: string; prefill: { name?: string; email?: string }; customerId?: string; recurring?: boolean }
  | { kind: "stripe"; url: string }
  | { kind: "mock" };

/** What is being bought. The server prices it; the app's price is only for display. */
export type Purchase =
  | { kind: "plan"; plan: "starter" | "pro" | "agency"; cycle: BillingCycle }
  | { kind: "renewal" }
  | { kind: "ai_fixes"; quantity: number }
  | { kind: "credits"; packId: string };

export interface HelpArticle {
  id: string;
  category: "Getting started" | "Importing apps" | "Launch Check" | "Billing" | "Publishing";
  title: string;
  summary: string;
  sections: { heading: string; body: string }[];
}

/** Workspace spending controls for builder credits. */
export interface SpendControls {
  /** Most credits the workspace may use per billing month. null = up to the plan's allowance. */
  monthlyCap: number | null;
  /** Warn when this share (percent) of the allowance or cap is used. null = no warning. */
  alertAt: number | null;
  /** Ask before sending a builder request estimated at this many credits or more. null = never ask. */
  confirmFrom: number | null;
}
