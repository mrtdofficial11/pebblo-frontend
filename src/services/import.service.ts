import { db } from "@/mocks/db";
import { fakeLatency, mockResponse, newId, isoMinutesAgo, readForcedState } from "@/mocks/latency";
import type { ImportInput, ImportResult, Project, RepoOption } from "@/types";
import { USE_MOCKS } from "@/lib/api-client";
import { httpImportService } from "./http/imports";

export const analyzeSteps: { label: string; detail: string }[] = [
  { label: "Reading files", detail: "Read 148 files (12,406 lines). Skipped node_modules and build output." },
  { label: "Detecting framework", detail: "Found: React 18 + Vite, TypeScript, Tailwind CSS." },
  { label: "Finding database and auth", detail: "Found: Supabase client (src/lib/supabase.ts), Supabase Auth with email login." },
  { label: "Finding payment code", detail: "Found: Razorpay SDK in src/lib/payments.ts and a webhook in api/razorpay-webhook.ts." },
  { label: "Reading environment files", detail: "Found .env.example with 4 variables, and a .env file inside public/." },
  { label: "Preparing checks", detail: "Queued 14 checks across security, database, payments, rate limits, deploy and store readiness." },
];

export interface ImportService {
  listRepos(): Promise<RepoOption[]>;
  /** `detail` is what the step found (sent by the server; the mock uses the fixed text in analyzeSteps). */
  analyze(input: ImportInput, onStep: (index: number, detail?: string) => void, signal?: AbortSignal): Promise<{ result: ImportResult; project: Project }>;
  joinWaitlist(source: string, email: string): Promise<void>;
}

const sourceMap: Record<ImportInput["source"], Project["source"]> = {
  github: "github",
  gitlab: "gitlab",
  zip: "zip",
  lovable: "lovable",
  bolt: "bolt",
  replit: "replit",
  v0: "v0",
  cursor: "github",
  emergent: "other",
  base44: "other",
};

function nameFrom(input: ImportInput) {
  const raw = input.repoUrl?.split("/").filter(Boolean).pop() ?? input.fileName?.replace(/\.zip$/i, "") ?? "Imported app";
  return raw.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

const mockImportService: ImportService = {
  listRepos: () =>
    mockResponse([
      { fullName: "aarav-mehta/kirana-shop", updatedAt: isoMinutesAgo(60 * 5), private: true },
      { fullName: "aarav-mehta/glow-salon", updatedAt: isoMinutesAgo(60 * 30), private: true },
      { fullName: "aarav-mehta/portfolio", updatedAt: isoMinutesAgo(60 * 50), private: false },
      { fullName: "aarav-mehta/tiffin-orders", updatedAt: isoMinutesAgo(60 * 24 * 4), private: true },
      { fullName: "aarav-mehta/yoga-classes", updatedAt: isoMinutesAgo(60 * 24 * 12), private: false },
      { fullName: "aarav-mehta/expense-tracker", updatedAt: isoMinutesAgo(60 * 24 * 40), private: true },
    ]),

  async analyze(input, onStep, signal) {
    for (let i = 0; i < analyzeSteps.length; i++) {
      if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
      onStep(i);
      await fakeLatency(700, 1200);
      // Repos named "broken" (or a forced error) fail at step 2, to show the error state.
      if (i === 1 && (readForcedState() === "error" || /broken/i.test(input.repoUrl ?? input.fileName ?? ""))) {
        throw new Error("We could not read this repository.");
      }
    }
    onStep(analyzeSteps.length);
    const project: Project = {
      id: newId("p"),
      name: nameFrom(input),
      workspaceId: "ws_main",
      source: sourceMap[input.source],
      status: "draft",
      updatedAt: new Date().toISOString(),
      github: input.repoUrl && /github\.com/i.test(input.repoUrl) ? { repo: input.repoUrl.replace(/^https?:\/\/github\.com\//, ""), sync: "synced" } : undefined,
    };
    db.write((d) => d.projects.unshift(project));
    return {
      project,
      result: {
        framework: "React 18 + Vite",
        database: "Supabase (Postgres)",
        auth: "Supabase Auth",
        payments: "Razorpay",
        files: 148,
        lines: 12406,
        found: [
          "Supabase client with the public key in src/lib/supabase.ts",
          "Razorpay secret key used in front-end code",
          "A payment webhook in api/razorpay-webhook.ts",
          "An admin page at /admin",
          "A .env file inside the public folder",
          "4 tables: bookings, customers, services, orders",
        ],
      },
    };
  },

  async joinWaitlist() {
    await fakeLatency();
  },
};

export const importService: ImportService = USE_MOCKS ? mockImportService : httpImportService;
