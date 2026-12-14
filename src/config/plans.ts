import type { BillingCycle, Money, PlanId } from "@/types";

/**
 * Single source of truth for pricing. Change numbers here; no component holds a price.
 * Credit and limit numbers are placeholders until real usage data is in.
 */
export interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  monthly: Money;
  badge?: string;
  features: string[];
  cta: string;
}

/** Annual billing charges 10 months: "2 months free". */
export const ANNUAL_MONTHS_CHARGED = 10;

export const plans: Plan[] = [
  {
    id: "free",
    name: "Free",
    tagline: "Try the builder and see your first report.",
    monthly: { INR: 0, USD: 0 },
    features: ["1 Launch Check scan (report only)", "10 builder credits / month", "1 project"],
    cta: "Start free",
  },
  {
    id: "starter",
    name: "Starter",
    tagline: "For a first app heading to real users.",
    monthly: { INR: 499, USD: 7 },
    features: ["3 Launch Check scans", "1 AI fix pull request", "50 builder credits / month", "3 projects"],
    cta: "Choose Starter",
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "For makers shipping and fixing every week.",
    monthly: { INR: 1499, USD: 19 },
    badge: "Most popular",
    features: [
      "Unlimited Launch Check scans",
      "5 AI fix pull requests",
      "200 builder credits / month",
      "Weekly re-scans",
      "10 projects",
      "GitHub sync",
      "Custom domain",
    ],
    cta: "Choose Pro",
  },
  {
    id: "agency",
    name: "Agency",
    tagline: "For studios running apps for clients.",
    monthly: { INR: 4999, USD: 59 },
    features: ["25 projects", "20 AI fix pull requests", "800 builder credits / month", "White-label reports", "5 team seats"],
    cta: "Choose Agency",
  },
];

/** Plans shown in the home page teaser. */
export const teaserPlanIds: PlanId[] = ["free", "pro", "agency"];

export const extraAiFix: Money = { INR: 299, USD: 4 };

/** Credit pack prices (set your own before launch), used by billing in the web app and charged by the backend. */
export const creditPacks: { id: string; credits: number; price: Money }[] = [
  { id: "pack-s", credits: 100, price: { INR: 899, USD: 10 } },
  { id: "pack-m", credits: 300, price: { INR: 2399, USD: 27 } },
  { id: "pack-l", credits: 1000, price: { INR: 6999, USD: 79 } },
];

export function planPrice(plan: Plan, cycle: BillingCycle): Money {
  const factor = cycle === "annual" ? ANNUAL_MONTHS_CHARGED : 1;
  return { INR: plan.monthly.INR * factor, USD: plan.monthly.USD * factor };
}

/** Full comparison matrix on /pricing. `true` = included, `false` = not, string = value. */
export type MatrixCell = boolean | string;

export const pricingMatrix: { group: string; rows: { label: string; values: Record<PlanId, MatrixCell> }[] }[] = [
  {
    group: "Build",
    rows: [
      { label: "Builder credits / month", values: { free: "10", starter: "50", pro: "200", agency: "800" } },
      { label: "Projects", values: { free: "1", starter: "3", pro: "10", agency: "25" } },
      { label: "Live preview and publishing", values: { free: true, starter: true, pro: true, agency: true } },
      { label: "Custom domain", values: { free: false, starter: false, pro: true, agency: true } },
    ],
  },
  {
    group: "Launch Check",
    rows: [
      { label: "Scans", values: { free: "1", starter: "3", pro: "Unlimited", agency: "Unlimited" } },
      { label: "Weekly re-scans", values: { free: false, starter: false, pro: true, agency: true } },
      { label: "AI fix pull requests", values: { free: false, starter: "1", pro: "5", agency: "20" } },
      { label: "White-label reports", values: { free: false, starter: false, pro: false, agency: true } },
    ],
  },
  {
    group: "Code and team",
    rows: [
      { label: "Code export (ZIP)", values: { free: true, starter: true, pro: true, agency: true } },
      { label: "GitHub sync", values: { free: false, starter: false, pro: true, agency: true } },
      { label: "Team seats", values: { free: "1", starter: "1", pro: "3", agency: "5" } },
    ],
  },
];
