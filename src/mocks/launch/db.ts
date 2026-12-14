import { storage } from "@/lib/storage";
import { isoMinutesAgo } from "@/mocks/latency";
import type { Category, Finding, RescanSchedule, ScanRecord, Severity } from "@/types";
import { findingTemplates, makeFinding } from "./findings";

/** Mock store for B3: scans and findings. Persists across reloads. */
interface LaunchDb {
  scans: ScanRecord[];
  findings: Finding[];
  schedules: RescanSchedule[];
}

// v2 adds the rate-limit and input checks (and drops the old help orders).
const KEY = "sr-mock-launch-v2";

/** Points a finding is worth when it is fixed or ignored. */
export const severityPoints: Record<Severity, number> = { critical: 8, high: 5, medium: 3, low: 1 };

const allKeys = findingTemplates.map((t) => t.key);

export function countOpen(findings: Finding[]): Record<Severity, number> {
  const c = { critical: 0, high: 0, medium: 0, low: 0 };
  findings.filter((f) => f.status === "open").forEach((f) => c[f.severity]++);
  return c;
}

/** Category scores from open findings (shown as bars on the report). */
export function categoryScores(findings: Finding[]): Record<Category, number> {
  const cats: Category[] = ["secrets", "database", "login", "payments", "headers", "packages", "deploy", "performance", "seo", "store", "abuse"];
  const penalty: Record<Severity, number> = { critical: 45, high: 25, medium: 15, low: 8 };
  const out = Object.fromEntries(cats.map((c) => [c, 100])) as Record<Category, number>;
  findings.filter((f) => f.status === "open").forEach((f) => (out[f.category] = Math.max(15, out[f.category] - penalty[f.severity])));
  out.performance = 88;
  return out;
}

function scan(id: string, projectId: string, projectName: string, source: ScanRecord["source"], score: number, minutesAgo: number, findings: Finding[]): ScanRecord {
  return {
    id,
    projectId,
    projectName,
    source,
    status: "completed",
    score,
    counts: countOpen(findings),
    categoryScores: categoryScores(findings),
    startedAt: isoMinutesAgo(minutesAgo),
    finishedAt: isoMinutesAgo(minutesAgo - 1),
    durationSec: 48,
  };
}

function seed(): LaunchDb {
  const k1 = allKeys.map((k) => makeFinding("s_kirana_1", k));
  const k2 = allKeys.map((k) => makeFinding("s_kirana_2", k, ["admin-login", "cors", "alt-text"].includes(k) ? "fixed" : "open"));
  const glow = ["webhook-signature", "csp", "packages", "alt-text", "sitemap", "store-icons"].map((k) => makeFinding("s_glow_1", k));
  const port = ["csp", "alt-text", "sitemap"].map((k) => makeFinding("s_portfolio_1", k));

  return {
    scans: [
      scan("s_kirana_2", "p_kirana", "Kirana Online Shop", "lovable", 71, 60 * 5, k2),
      scan("s_glow_1", "p_glow", "Glow Salon Booking", "built", 78, 60 * 30, glow),
      scan("s_portfolio_1", "p_portfolio", "Portfolio", "built", 91, 60 * 50, port),
      scan("s_kirana_1", "p_kirana", "Kirana Online Shop", "lovable", 54, 60 * 72, k1),
    ],
    findings: [...k1, ...k2, ...glow, ...port],
    schedules: [{ projectId: "p_kirana", enabled: true, weekday: 1, alertOnDrop: true }],
  };
}

let state: LaunchDb = storage.get<LaunchDb>(KEY, seed());
state.schedules ??= [];

// Scans run in the browser tab. A reload stops them, so mark leftovers as failed.
state.scans.forEach((s) => {
  if (s.status === "running") Object.assign(s, { status: "failed", finishedAt: new Date().toISOString() });
});

export const launchDb = {
  read: () => state,
  write(update: (d: LaunchDb) => void) {
    const next = structuredClone(state);
    update(next);
    state = next;
    storage.set(KEY, state);
  },
};
