import { launchDb } from "@/mocks/launch/db";
import { templateByKey, templateKeyOf } from "@/mocks/launch/findings";
import { fakeLatency, mockResponse, newId, readForcedState } from "@/mocks/latency";
import { db } from "@/mocks/db";
import type { Fix, FixPlan } from "@/types";
import { USE_MOCKS } from "@/lib/api-client";
import { httpFixService } from "./http/fixes";

export const fixSteps = ["Understanding the issue", "Writing the fix", "Testing", "Ready"];

export interface GeneratedFix extends Fix {
  plan: FixPlan;
  isImported: boolean;
}

/** Contract for /fixes, /fixes/:id/pull-request, /fixes/:id/apply. */
export interface FixService {
  generateFix(findingId: string, onStep: (step: number) => void, signal?: AbortSignal): Promise<GeneratedFix>;
  openPullRequest(fix: GeneratedFix): Promise<NonNullable<Fix["pullRequest"]>>;
  applyFix(fix: GeneratedFix): Promise<{ versionId: string }>;
}

/** The packages fix fails on its first attempt, to show the failure state. */
let packagesAttempts = 0;
let prNumber = 41;

const mockFixService: FixService = {
  async generateFix(findingId, onStep, signal) {
    const key = templateKeyOf(findingId);
    const t = templateByKey(key);
    for (let i = 0; i < fixSteps.length - 1; i++) {
      if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
      onStep(i);
      await fakeLatency(600, 1100);
    }
    if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
    if (readForcedState() === "error" || (key === "packages" && packagesAttempts++ === 0)) {
      throw new Error(
        key === "packages" ? "The updated packages broke 2 tests in our test run, so we stopped." : "Our test run did not pass, so we stopped.",
      );
    }
    onStep(fixSteps.length - 1);
    const finding = launchDb.read().findings.find((f) => f.id === findingId);
    const scan = launchDb.read().scans.find((s) => s.id === finding?.scanId);
    const project = db.read().projects.find((p) => p.id === scan?.projectId);
    return {
      id: newId("fix"),
      findingIds: [findingId],
      explanation: t.fix.explanation,
      risk: t.fix.risk,
      files: [t.fix.file],
      diff: `--- a/${t.fix.file}\n+++ b/${t.fix.file}\n${t.fix.before.split("\n").map((l) => `-${l}`).join("\n")}\n${t.fix.after.split("\n").map((l) => `+${l}`).join("\n")}\n`,
      credits: t.fix.credits,
      status: "ready",
      plan: t.fix,
      isImported: !!project && project.source !== "built",
    };
  },

  async openPullRequest(fix) {
    prNumber += 1;
    // Link to the fix's own project; GitLab projects get a merge request link.
    const finding = launchDb.read().findings.find((f) => f.id === fix.findingIds[0]);
    const scan = launchDb.read().scans.find((x) => x.id === finding?.scanId);
    const project = db.read().projects.find((p) => p.id === scan?.projectId);
    const slug = project?.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "your-app";
    const url =
      project?.source === "gitlab"
        ? `https://gitlab.com/you/${slug}/-/merge_requests/${prNumber}`
        : `https://github.com/${project?.github?.repo ?? `you/${slug}`}/pull/${prNumber}`;
    return mockResponse({ number: prNumber, url, status: "open" as const });
  },

  async applyFix() {
    return mockResponse({ versionId: newId("v") });
  },
};

export const fixService: FixService = USE_MOCKS ? mockFixService : httpFixService;
