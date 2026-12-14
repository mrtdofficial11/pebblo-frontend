import { fakeLatency, readForcedState } from "@/mocks/latency";
import { api, USE_MOCKS } from "@/lib/api-client";
import type { Severity } from "@/types";

/** One problem found from outside the app, without access to its code. */
export interface QuickFinding {
  id: string;
  severity: Severity;
  title: string;
  /** Short plain-English line. Full detail and the fix need a free account. */
  teaser: string;
}

export interface QuickCheckResult {
  url: string;
  /** Score from the outside checks only. The full check usually finds more. */
  score: number;
  findings: QuickFinding[];
  /** Checks that need the code (repo) and were not run. */
  skipped: string[];
}

/** Steps shown while the outside check runs. */
export const quickCheckSteps = [
  "Loading your site",
  "Reading the page source for keys",
  "Looking for exposed .env and .git files",
  "Checking security headers",
  "Checking SEO and speed basics",
];

/** POST /public/quick-check (no login; 5 checks per 10 minutes per visitor; one result per site per 10 minutes). */
export interface QuickCheckService {
  run(url: string, onStep: (done: number) => void): Promise<QuickCheckResult>;
}

/** Accepts "myshop.in" or "https://myshop.in/path"; returns a clean https origin or null. */
export function normalizeSiteUrl(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (!/\.[a-z]{2,}$/i.test(u.hostname) || /^(localhost|127\.|10\.|192\.168\.)/.test(u.hostname)) return null;
    if (u.hostname === "github.com") return null;
    return `https://${u.hostname}`;
  } catch {
    return null;
  }
}

const pool: QuickFinding[] = [
  { id: "bundle-key", severity: "critical", title: "A secret key is visible in your page source", teaser: "Anyone can copy it from the browser and use it as you." },
  { id: "dotenv", severity: "critical", title: "Your .env file can be downloaded", teaser: "It usually holds database and payment keys." },
  { id: "csp", severity: "medium", title: "No Content-Security-Policy header", teaser: "Makes script injection attacks easier." },
  { id: "hsts", severity: "medium", title: "HTTPS is not enforced with HSTS", teaser: "Visitors on public Wi-Fi can be sent to a fake copy." },
  { id: "frame", severity: "low", title: "The site can be shown inside other sites", teaser: "Lets others trick users into clicking hidden buttons." },
  { id: "meta", severity: "low", title: "Missing page description and social preview", teaser: "Links look plain when shared on WhatsApp and search." },
  { id: "images", severity: "low", title: "Large images slow the first load", teaser: "3 images are over 1 MB on a phone connection." },
];

/** Same URL, same mock result, so demos are repeatable. */
function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

const mockQuickCheckService: QuickCheckService = {
  async run(url, onStep) {
    for (let i = 0; i < quickCheckSteps.length; i++) {
      await fakeLatency(650, 900);
      onStep(i + 1);
    }
    if (readForcedState() === "error" || /broken|down/.test(url)) throw new Error("We could not load that site. Check the address and that it is online.");
    const h = hash(url);
    const findings = pool.filter((f, i) => (f.severity === "critical" ? (h >> i) % 3 === 0 : (h >> i) % 4 !== 0));
    const penalty = { critical: 22, high: 12, medium: 7, low: 3 } as const;
    const score = Math.max(28, 100 - findings.reduce((n, f) => n + penalty[f.severity], 0));
    return {
      url,
      score: findings.some((f) => f.severity === "critical") ? Math.min(score, 69) : score,
      findings,
      skipped: ["Database rules", "Login protection", "Payment webhooks", "Rate limits and input checks", "Vulnerable packages", "Build and deploy errors"],
    };
  },
};

/**
 * The server does all the checks in one request (a few seconds). The steps move on a timer meanwhile, and
 * the last one is ticked when the answer arrives.
 */
const httpQuickCheckService: QuickCheckService = {
  async run(url, onStep) {
    let done = 0;
    const timer = setInterval(() => done < quickCheckSteps.length - 1 && onStep(++done), 1200);
    try {
      const result = await api.post<QuickCheckResult>("/public/quick-check", { url });
      onStep(quickCheckSteps.length);
      return result;
    } finally {
      clearInterval(timer);
    }
  },
};

export const quickCheckService: QuickCheckService = USE_MOCKS ? mockQuickCheckService : httpQuickCheckService;
