/** Shared domain types. These mirror the backend contracts (doc section 5). */

export type Currency = "INR" | "USD";
export type BillingCycle = "monthly" | "annual";
export type Money = Record<Currency, number>;

export type Severity = "critical" | "high" | "medium" | "low";
export type Category =
  | "secrets"
  | "database"
  | "login"
  | "payments"
  | "headers"
  | "packages"
  | "deploy"
  | "performance"
  | "seo"
  | "store"
  | "abuse";

export type PlanId = "free" | "starter" | "pro" | "agency";

export interface User {
  id: string;
  name: string;
  email: string;
  /** False until the emailed code is entered; the API refuses most changes until then. */
  emailVerified?: boolean;
  plan: PlanId;
  currency: Currency;
  onboarding?: { goal: string; tools: string[]; country: string };
  /** May post incidents on the status page (STAFF_EMAILS on the server). */
  staff?: boolean;
}

export interface Project {
  id: string;
  templateId?: string;
  /** Set when the app was started from a screenshot on the New app page. */
  startedFrom?: { kind: "screenshot" | "figma"; fileName: string; prompt?: string; image?: string; link?: string };
  name: string;
  workspaceId: string;
  source: "built" | "github" | "gitlab" | "zip" | "lovable" | "bolt" | "replit" | "v0" | "other";
  status: "draft" | "live" | "needs_attention";
  latestScore?: number;
  liveUrl?: string;
  updatedAt: string;
  github?: { repo: string; sync: "synced" | "ahead" | "behind" };
  supabase?: { projectRef: string; connected: boolean };
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  steps?: { label: string; status: "done" | "running" }[];
  files?: string[];
  mode: "plan" | "build";
  creditsUsed?: number;
  suggestions?: string[];
  /** Small data-URL preview of an image the user started from. */
  image?: string;
  feedback?: "up" | "down";
  createdAt: string;
}

export interface FileNode {
  path: string;
  content: string;
  language: string;
  changedByAi?: boolean;
}

export interface Version {
  id: string;
  label: string;
  kind: "ai" | "manual" | "visual" | "restore";
  createdAt: string;
  summary: string;
}

export interface Finding {
  id: string;
  scanId: string;
  category: Category;
  severity: Severity;
  title: string;
  explanation: string;
  why: string;
  howToFix: string;
  file?: string;
  line?: number;
  snippet?: string;
  status: "open" | "fixed" | "ignored";
  ignoreReason?: string;
}

export interface Scan {
  id: string;
  projectId: string;
  status: "running" | "completed" | "failed";
  score?: number;
  categoryScores?: Record<Category, number>;
  counts?: Record<Severity, number>;
  startedAt: string;
  finishedAt?: string;
}

export interface Fix {
  id: string;
  findingIds: string[];
  explanation: string;
  risk: "low" | "medium" | "high";
  files: string[];
  diff: string;
  credits: number;
  status: "generating" | "ready" | "applied" | "pr_opened" | "failed";
  pullRequest?: { number: number; url: string; status: "open" | "merged" | "closed" };
}

export interface ImportJob {
  id: string;
  source: Project["source"];
  status: "queued" | "analyzing" | "done" | "failed";
  steps: { label: string; status: "pending" | "running" | "done" | "failed"; detail?: string }[];
  detected?: { framework: string; database?: string; auth?: string; payments?: string[]; fileCount: number };
}

export interface Usage {
  credits: { used: number; total: number };
  scans: { used: number; total: number | "unlimited" };
  aiFixes: { used: number; total: number };
  projects: { used: number; total: number };
  resetsAt: string;
}

export interface Invoice {
  id: string;
  number: string;
  date: string;
  amount: number;
  currency: Currency;
  status: "paid" | "failed" | "refunded";
}

/* ---------- Web app (B1) ---------- */

export type ProjectSource = Project["source"];
export type ProjectStatus = Project["status"];

export interface Workspace {
  id: string;
  name: string;
}

export interface Template {
  id: string;
  name: string;
  description: string;
  category: "Business" | "Commerce" | "Personal" | "Internal tools" | "Content";
  tags: string[];
  features: string[];
  prompt: string;
}

export interface ActivityEvent {
  id: string;
  kind: "scan_finished" | "fix_pr_opened" | "published" | "credits_low" | "project_created" | "imported";
  text: string;
  projectId?: string;
  at: string;
}

export interface AppNotification {
  id: string;
  text: string;
  href: string;
  read: boolean;
  at: string;
}

export interface ScanSummary {
  id: string;
  projectId: string;
  projectName: string;
  score: number;
  critical: number;
  at: string;
}

export interface RecentPrompt {
  id: string;
  text: string;
  at: string;
}

export interface SignupInput {
  name: string;
  email: string;
  password: string;
}

export interface OnboardingAnswers {
  goal: "build" | "import" | "both";
  tools: string[];
  country: string;
  currency: Currency;
  building?: string;
}

export * from "./builder";
export * from "./launch";
export * from "./account";

/* ---------- Marketing site ---------- */

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  date: string;
  readingMinutes: number;
  author: { name: string; role: string };
  tags: string[];
  sections: { id: string; heading: string; paragraphs: string[] }[];
}

export interface FaqItem {
  q: string;
  a: string;
  group: "Product" | "Launch Check" | "Billing" | "Privacy";
}

