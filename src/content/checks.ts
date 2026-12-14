import {
  Activity,
  Bug,
  FileWarning,
  Gauge,
  Globe,
  KeyRound,
  Lock,
  Package,
  Search,
  Shield,
  ShieldCheck,
  Smartphone,
  TextCursorInput,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Category, Severity } from "@/types";

export interface CheckItem {
  id: string;
  icon: LucideIcon;
  title: string;
  why: string;
}

/** The 14 things Launch Check looks at. */
export const checks: CheckItem[] = [
  { id: "secrets", icon: KeyRound, title: "Exposed API keys and secrets", why: "A leaked secret key lets anyone charge cards, send email or read data as you." },
  { id: "rls", icon: Lock, title: "Database row-level security", why: "Without row rules, anyone with your public key can read or change every row." },
  { id: "login", icon: ShieldCheck, title: "Login protection on private pages", why: "Admin and account pages that open without a login leak customer data." },
  { id: "webhooks", icon: Wallet, title: "Payment webhooks (Razorpay, Stripe)", why: "Unverified webhooks let someone fake a payment and get the product for free." },
  { id: "headers", icon: Shield, title: "Security headers", why: "Headers like Content-Security-Policy block common script injection attacks." },
  { id: "packages", icon: Package, title: "Vulnerable packages", why: "Old dependencies with known issues are the easiest way in for attackers." },
  { id: "deploy", icon: Bug, title: "Build and deploy errors", why: "An app that works in preview can still fail to build for production." },
  { id: "dotfiles", icon: FileWarning, title: "Exposed .env and .git files", why: "These files hold keys and history and should never be reachable online." },
  { id: "rate-limits", icon: Gauge, title: "Rate limits on login, OTP and forms", why: "Without limits, bots can guess passwords and run up your SMS and email bills." },
  { id: "input", icon: TextCursorInput, title: "Server-side input checks", why: "If the server trusts the browser, people can change prices or save harmful text." },
  { id: "cors", icon: Globe, title: "CORS settings", why: "Allowing every origin lets other sites call your API with a user's session." },
  { id: "store", icon: Smartphone, title: "Play Store and App Store readiness", why: "Missing icons, privacy links or permissions get submissions rejected." },
  { id: "performance", icon: Activity, title: "Performance basics", why: "Slow first loads lose visitors before they see what you built." },
  { id: "seo", icon: Search, title: "SEO basics", why: "Titles, descriptions, alt text and a sitemap help people find you." },
];

export const severityInfo: Record<Severity, { label: string; meaning: string }> = {
  critical: { label: "Critical", meaning: "Fix before launch. Someone can take data or money today." },
  high: { label: "High", meaning: "Fix this week. A real risk once you have real users." },
  medium: { label: "Medium", meaning: "Worth fixing soon. Makes attacks easier or hurts reliability." },
  low: { label: "Low", meaning: "Polish. Improves reach, store approval or quality." },
};

/** Weights used to compute the score out of 100 (shown on /launch-check). */
export const scoreWeights: { label: string; weight: number }[] = [
  { label: "Security (secrets, headers, CORS, rate limits, input)", weight: 30 },
  { label: "Database rules", weight: 25 },
  { label: "Payments", weight: 15 },
  { label: "Deploy and packages", weight: 15 },
  { label: "Performance and SEO", weight: 10 },
  { label: "Store readiness", weight: 5 },
];

export interface SampleFinding {
  id: string;
  severity: Severity;
  category: Category;
  title: string;
  explanation: string;
  fixSummary: string;
}

/** Six findings for the sample report card on the marketing site. */
export const sampleFindings: SampleFinding[] = [
  {
    id: "f1",
    severity: "critical",
    category: "database",
    title: "Row-level security is off on table 'orders'",
    explanation: "Anyone with your public key can read every order, including phone numbers.",
    fixSummary: "Turn on row-level security and add a policy so customers only see their own orders.",
  },
  {
    id: "f2",
    severity: "critical",
    category: "secrets",
    title: "Secret key found in src/lib/payments.ts",
    explanation: "Your Razorpay secret key ships to every visitor's browser.",
    fixSummary: "Move the key to a server-side environment variable and call payments from a server function.",
  },
  {
    id: "f3",
    severity: "high",
    category: "payments",
    title: "Razorpay webhook does not verify the signature",
    explanation: "A fake request could mark an unpaid order as paid.",
    fixSummary: "Check the X-Razorpay-Signature header with your webhook secret before trusting the event.",
  },
  {
    id: "f4",
    severity: "high",
    category: "login",
    title: "Admin page opens without login",
    explanation: "/admin loads for anyone who guesses the address.",
    fixSummary: "Wrap the admin routes in an auth guard that checks the user's role.",
  },
  {
    id: "f5",
    severity: "medium",
    category: "headers",
    title: "No Content-Security-Policy header",
    explanation: "Injected scripts would run with full access to the page.",
    fixSummary: "Add a Content-Security-Policy header that allows only your own scripts.",
  },
  {
    id: "f6",
    severity: "low",
    category: "seo",
    title: "Missing alt text on 6 images",
    explanation: "Screen readers and search engines cannot describe these images.",
    fixSummary: "Add short, descriptive alt text to each image.",
  },
];
