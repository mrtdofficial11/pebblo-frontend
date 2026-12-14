import { storage } from "@/lib/storage";
import { isoMinutesAgo } from "@/mocks/latency";
import type { ActiveSession, Appearance, BillingDetails, EnvVar, Integration, Invoice, LoginEvent, NotificationPrefs, NotifyEvent, Profile, SavedMethod, SpendControls, Subscription, TeamMember } from "@/types";

/** Mock store for B4: billing, team, integrations, secrets and settings. Persists across reloads. */
export interface AccountDb {
  subscription: Subscription;
  usage: { credits: number; creditsTotal: number; scans: number; aiFixesUsed: number; aiFixesTotal: number; seatsTotal: number };
  invoices: Invoice[];
  /** The saved method for automatic renewal (null: off). */
  autopay: SavedMethod | null;
  billingDetails: BillingDetails;
  profile: Profile;
  workspaceName: string;
  members: TeamMember[];
  integrations: Integration[];
  envVars: EnvVar[];
  notificationPrefs: NotificationPrefs;
  twoFactor: boolean;
  /** Unused recovery codes (two-factor). */
  recoveryCodesLeft?: number;
  sessions: ActiveSession[];
  logins: LoginEvent[];
  appearance: Appearance;
  readNotifications: string[];
  spendControls: SpendControls;
}

const KEY = "sr-mock-account-v1";
/** Active teammate used by the builder's presence demo. */
const ROHAN: TeamMember = { id: "m3", name: "Rohan Iyer", email: "rohan@example.com", role: "editor", status: "active" };
const day = 24 * 60;
const allOn = { inApp: true, email: true, whatsapp: false, slack: false };

function seed(): AccountDb {
  return {
    subscription: { plan: "pro", cycle: "monthly", currency: "INR", renewsAt: new Date(Date.now() + 12 * 86_400_000).toISOString(), status: "active" },
    usage: { credits: 58, creditsTotal: 200, scans: 6, aiFixesUsed: 2, aiFixesTotal: 5, seatsTotal: 1 },
    invoices: [
      { id: "inv_3", number: "SR-2026-0311", date: isoMinutesAgo(18 * day), amount: 1499, currency: "INR", status: "paid" },
      { id: "inv_2", number: "SR-2026-0287", date: isoMinutesAgo(48 * day), amount: 1499, currency: "INR", status: "paid" },
      { id: "inv_1", number: "SR-2026-0241", date: isoMinutesAgo(78 * day), amount: 1499, currency: "INR", status: "failed" },
    ],
    autopay: { id: "pm_seed", kind: "upi", label: "UPI AutoPay (aarav@upi)", status: "active", provider: "Razorpay", currency: "INR", since: isoMinutesAgo(48 * day) },
    billingDetails: { name: "Aarav Mehta", company: "", gstin: "", address: "12 MG Road", city: "Pune", postalCode: "411001", country: "India" },
    profile: { name: "Aarav Mehta", email: "aarav@example.com", emailVerified: true, language: "en", currency: "INR", timeZone: "Asia/Kolkata" },
    workspaceName: "Aarav's workspace",
    members: [
      { id: "m1", name: "Aarav Mehta", email: "aarav@example.com", role: "owner", status: "active" },
      { id: "m2", name: "Neha Rao", email: "neha@example.com", role: "editor", status: "invited", invitedAt: isoMinutesAgo(2 * day) },
      ROHAN,
    ],
    integrations: [
      { id: "github", name: "GitHub", connected: true, account: "aarav-mehta", scopes: ["Read your repositories", "Open pull requests"], lastUsed: isoMinutesAgo(60 * 6) },
      { id: "gitlab", name: "GitLab", connected: false, scopes: ["Read your projects", "Open merge requests with fixes"] },
      { id: "slack", name: "Slack", connected: false, scopes: ["Post Launch Check results and fixes to a channel", "Message the builder from Slack"] },
      { id: "supabase", name: "Supabase", connected: true, account: "glow-salon-prod", scopes: ["Read table structure and rules", "Read rows (for previews only)"], lastUsed: isoMinutesAgo(60 * 30) },
      { id: "razorpay", name: "Razorpay", connected: false, scopes: ["Create orders in test mode", "Read payment status"] },
      { id: "stripe", name: "Stripe", connected: false, scopes: ["Create checkout sessions", "Read payment status"] },
    ],
    envVars: [
      { id: "e1", projectId: "p_glow", key: "SUPABASE_URL", value: "https://glow-salon.supabase.co", updatedAt: isoMinutesAgo(10 * day) },
      { id: "e2", projectId: "p_glow", key: "SUPABASE_ANON_KEY", value: "eyJhbGciOiJIUzI1NiJ9.mock.anon", updatedAt: isoMinutesAgo(10 * day) },
      { id: "e3", projectId: "p_kirana", key: "RAZORPAY_KEY_SECRET", value: "demo_secret_do_not_use", updatedAt: isoMinutesAgo(3 * day) },
      { id: "e4", projectId: "p_kirana", key: "RAZORPAY_WEBHOOK_SECRET", value: "whsec_mock_123", updatedAt: isoMinutesAgo(3 * day) },
    ],
    notificationPrefs: {
      scan_finished: { ...allOn },
      fix_pr: { ...allOn },
      rescan_drop: { ...allOn, slack: true },
      credits_low: { inApp: true, email: true, whatsapp: true, slack: false },
      product_news: { inApp: true, email: false, whatsapp: false, slack: false },
    },
    twoFactor: false,
    sessions: [
      { id: "s1", device: "Chrome on Windows", location: "Pune, IN", lastActive: new Date().toISOString(), current: true },
      { id: "s2", device: "Safari on iPhone", location: "Pune, IN", lastActive: isoMinutesAgo(60 * 5) },
      { id: "s3", device: "Firefox on macOS", location: "Mumbai, IN", lastActive: isoMinutesAgo(4 * day) },
    ],
    logins: [
      { id: "l1", at: isoMinutesAgo(30), device: "Chrome on Windows", location: "Pune, IN", result: "success" },
      { id: "l2", at: isoMinutesAgo(60 * 5), device: "Safari on iPhone", location: "Pune, IN", result: "success" },
      { id: "l3", at: isoMinutesAgo(2 * day), device: "Unknown device", location: "Singapore, SG", result: "failed" },
      { id: "l4", at: isoMinutesAgo(4 * day), device: "Firefox on macOS", location: "Mumbai, IN", result: "success" },
    ],
    appearance: { density: "comfortable", reducedMotion: false },
    readNotifications: [],
    spendControls: { monthlyCap: null, alertAt: 80, confirmFrom: 3 },
  };
}

let state: AccountDb = { ...seed(), ...storage.get<Partial<AccountDb>>(KEY, {}) };
// Saved data from before new integrations were added: append the missing ones.
// One-time: saved data from before Rohan joined gets him added (removing him later sticks).
if (!storage.get<boolean>("sr-mock-team-rohan", false)) {
  if (!state.members.some((m) => m.id === ROHAN.id)) state.members.push(ROHAN);
  storage.set("sr-mock-team-rohan", true);
  storage.set(KEY, state);
}
// Older saved prefs: add new events and channels with their defaults, drop removed ones.
{
  const def = seed().notificationPrefs;
  const saved = state.notificationPrefs as Partial<NotificationPrefs>;
  state.notificationPrefs = Object.fromEntries(
    (Object.keys(def) as NotifyEvent[]).map((e) => [e, { ...def[e], ...saved[e] }]),
  ) as NotificationPrefs;
}
state.integrations = seed().integrations.map((i) => state.integrations.find((x) => x.id === i.id) ?? i);

export const accountDb = {
  read: () => state,
  write(update: (d: AccountDb) => void) {
    const next = structuredClone(state);
    update(next);
    state = next;
    storage.set(KEY, state);
  },
  reset() {
    state = seed();
    storage.set(KEY, state);
  },
};
