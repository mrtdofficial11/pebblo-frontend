# Backend handoff: data contracts

These types live in `src/types/index.ts`. Keep the two in sync.

```ts
type Currency = "INR" | "USD";
type Severity = "critical" | "high" | "medium" | "low";
type Category = "secrets" | "database" | "login" | "payments" | "headers" | "packages" | "deploy" | "performance" | "seo" | "store";
interface User { id: string; name: string; email: string; plan: PlanId; currency: Currency; onboarding?: { goal: string; tools: string[]; country: string } }
type PlanId = "free" | "starter" | "pro" | "agency";
interface Project {
  id: string; name: string; workspaceId: string;
  source: "built" | "github" | "zip" | "lovable" | "bolt" | "replit" | "v0" | "other";
  status: "draft" | "live" | "needs_attention";
  latestScore?: number; liveUrl?: string; updatedAt: string;
  github?: { repo: string; sync: "synced" | "ahead" | "behind" };
  supabase?: { projectRef: string; connected: boolean };
}
interface ChatMessage { id: string; role: "user" | "assistant"; text: string; steps?: { label: string; status: "done" | "running" }[]; files?: string[]; mode: "plan" | "build"; creditsUsed?: number; createdAt: string }
interface FileNode { path: string; content: string; language: string; changedByAi?: boolean }
interface Version { id: string; label: string; kind: "ai" | "manual" | "visual" | "restore"; createdAt: string; summary: string }
interface Finding {
  id: string; scanId: string; category: Category; severity: Severity;
  title: string; explanation: string; why: string; howToFix: string;
  file?: string; line?: number; snippet?: string;
  status: "open" | "fixed" | "ignored"; ignoreReason?: string;
}
interface Scan { id: string; projectId: string; status: "running" | "completed" | "failed"; score?: number; categoryScores?: Record<Category, number>; counts?: Record<Severity, number>; startedAt: string; finishedAt?: string }
interface Fix { id: string; findingIds: string[]; explanation: string; risk: "low" | "medium" | "high"; files: string[]; diff: string; credits: number; status: "generating" | "ready" | "applied" | "pr_opened" | "failed"; pullRequest?: { number: number; url: string; status: "open" | "merged" | "closed" } }
interface ImportJob { id: string; source: Project["source"]; status: "queued" | "analyzing" | "done" | "failed"; steps: { label: string; status: "pending" | "running" | "done" | "failed"; detail?: string }[]; detected?: { framework: string; database?: string; auth?: string; payments?: string[]; fileCount: number } }
interface HelpOrder { id: string; packageId: "quick_fix" | "launch_check" | "full_launch"; projectId: string; status: "requested" | "in_progress" | "waiting" | "delivered"; price: { amount: number; currency: Currency }; messages: { from: "user" | "team"; text: string; at: string }[] }
interface Usage { credits: { used: number; total: number }; scans: { used: number; total: number | "unlimited" }; aiFixes: { used: number; total: number }; projects: { used: number; total: number }; resetsAt: string }
interface Invoice { id: string; number: string; date: string; amount: number; currency: Currency; status: "paid" | "failed" | "refunded" }
```
