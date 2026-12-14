import { categoryScores, countOpen, launchDb, severityPoints } from "@/mocks/launch/db";
import { findingTemplates, makeFinding } from "@/mocks/launch/findings";
import { fakeLatency, mockQuery, mockResponse, newId, readForcedState } from "@/mocks/latency";
import { db } from "@/mocks/db";
import type { Finding, ScanRecord, ScanReport } from "@/types";
import { USE_MOCKS } from "@/lib/api-client";
import { httpScanService } from "./http/scans";

export const scanCategoryLabels = [
  "Secrets",
  "Database rules",
  "Login protection",
  "Payments",
  "Security headers",
  "Rate limits and input",
  "Packages",
  "Deploy and store readiness",
];

export interface ScanProgress {
  done: number;
  found: number;
}

/** Contract for /projects/:id/scans, /scans/:id, /findings/:id/ignore. */
export interface ScanService {
  listScans(): Promise<ScanRecord[]>;
  getScan(scanId: string): Promise<ScanReport | null>;
  /** Creates a running scan and returns at once; `run` finishes it. */
  startScan(projectId: string): Promise<ScanRecord>;
  run(scanId: string, onProgress: (p: ScanProgress) => void): Promise<ScanRecord>;
  ignoreFinding(findingId: string, reason: string): Promise<Finding>;
  setFindingStatus(findingId: string, status: Finding["status"]): Promise<{ finding: Finding; scan: ScanRecord }>;
  setPublicLink(scanId: string, on: boolean): Promise<void>;
  /** Downloads the finished report as a PDF. The mock has no file, so it returns null. */
  downloadPdf(scanId: string): Promise<{ fileName: string } | null>;
}

/** Recompute counts, category scores and score after a finding changes. */
function rescore(scanId: string, findingId: string, from: Finding["status"], to: Finding["status"]) {
  launchDb.write((d) => {
    const s = d.scans.find((x) => x.id === scanId);
    const f = d.findings.find((x) => x.id === findingId);
    if (!s || !f) return;
    const pts = severityPoints[f.severity];
    const wasOpen = from === "open";
    const isOpen = to === "open";
    let score = (s.score ?? 0) + (wasOpen && !isOpen ? pts : !wasOpen && isOpen ? -pts : 0);
    const findings = d.findings.filter((x) => x.scanId === scanId);
    // An open critical finding keeps the score below "launch-ready" (85).
    if (findings.some((x) => x.severity === "critical" && x.status === "open")) score = Math.min(score, 84);
    s.score = Math.max(0, Math.min(100, score));
    s.counts = countOpen(findings);
    s.categoryScores = categoryScores(findings);
  });
  const s = launchDb.read().scans.find((x) => x.id === scanId)!;
  db.write((d) => {
    const p = d.projects.find((x) => x.id === s.projectId);
    const latest = launchDb.read().scans.filter((x) => x.projectId === s.projectId && x.status === "completed").sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
    if (p && latest?.id === s.id) p.latestScore = s.score;
  });
}

const mockScanService: ScanService = {
  listScans: () => mockQuery([...launchDb.read().scans].sort((a, b) => b.startedAt.localeCompare(a.startedAt)), []),

  async getScan(scanId) {
    const d = launchDb.read();
    const scan = d.scans.find((s) => s.id === scanId);
    if (!scan) return mockQuery(null, null);
    const report: ScanReport = {
      scan,
      findings: d.findings.filter((f) => f.scanId === scanId),
      history: d.scans.filter((s) => s.projectId === scan.projectId && s.status === "completed").sort((a, b) => a.startedAt.localeCompare(b.startedAt)),
    };
    return mockQuery(report, { ...report, findings: [] });
  },

  async startScan(projectId) {
    const project = db.read().projects.find((p) => p.id === projectId);
    if (!project) throw new Error("Project not found.");
    const scan: ScanRecord = {
      id: newId("s"),
      projectId,
      projectName: project.name,
      source: project.source,
      status: "running",
      startedAt: new Date().toISOString(),
    };
    launchDb.write((d) => d.scans.unshift(scan));
    return mockResponse(scan);
  },

  async run(scanId, onProgress) {
    let found = 0;
    const perCategory = [2, 2, 1, 1, 2, 1, 3];
    for (let i = 0; i < scanCategoryLabels.length; i++) {
      await fakeLatency(700, 1300);
      found += perCategory[i];
      onProgress({ done: i + 1, found });
    }
    const failed = readForcedState() === "error";
    const scan = launchDb.read().scans.find((s) => s.id === scanId)!;
    // Re-scans keep fixes and ignores from the previous completed scan of the project.
    const previous = launchDb.read().scans.find((s) => s.projectId === scan.projectId && s.status === "completed" && s.id !== scanId);
    const prevFindings = previous ? launchDb.read().findings.filter((f) => f.scanId === previous.id) : [];
    const keys = prevFindings.length ? prevFindings.map((f) => f.id.split(":")[1]) : findingTemplates.map((t) => t.key).filter((_, i) => i % 2 === 0 || i > 8);
    const findings = keys.map((k) => {
      const prev = prevFindings.find((f) => f.id.endsWith(`:${k}`));
      const f = makeFinding(scanId, k, prev?.status === "open" || !prev ? "open" : prev.status);
      if (prev?.ignoreReason) f.ignoreReason = prev.ignoreReason;
      return f;
    });
    const open = findings.filter((f) => f.status === "open");
    let score = 100 - open.reduce((sum, f) => sum + severityPoints[f.severity] * 1.4, 0);
    if (open.some((f) => f.severity === "critical")) score = Math.min(score, 84);
    launchDb.write((d) => {
      const s = d.scans.find((x) => x.id === scanId)!;
      if (failed) {
        s.status = "failed";
        s.finishedAt = new Date().toISOString();
        return;
      }
      Object.assign(s, {
        status: "completed",
        score: Math.round(Math.max(20, score)),
        counts: countOpen(findings),
        categoryScores: categoryScores(findings),
        finishedAt: new Date().toISOString(),
        durationSec: 9,
      });
      d.findings.push(...findings);
    });
    const done = launchDb.read().scans.find((s) => s.id === scanId)!;
    if (done.status === "completed")
      db.write((d) => {
        const p = d.projects.find((x) => x.id === done.projectId);
        if (p) Object.assign(p, { latestScore: done.score, status: done.counts!.critical > 0 ? "needs_attention" : p.status === "needs_attention" ? "draft" : p.status });
      });
    if (failed) throw new Error("The scan could not finish. Nothing was charged.");
    return structuredClone(done);
  },

  async ignoreFinding(findingId, reason) {
    await mockResponse(null);
    const f = launchDb.read().findings.find((x) => x.id === findingId);
    if (!f) throw new Error("Finding not found.");
    const from = f.status;
    launchDb.write((d) => Object.assign(d.findings.find((x) => x.id === findingId)!, { status: "ignored", ignoreReason: reason }));
    rescore(f.scanId, findingId, from, "ignored");
    return structuredClone(launchDb.read().findings.find((x) => x.id === findingId)!);
  },

  async setFindingStatus(findingId, status) {
    await mockResponse(null);
    const f = launchDb.read().findings.find((x) => x.id === findingId);
    if (!f) throw new Error("Finding not found.");
    const from = f.status;
    launchDb.write((d) => {
      const x = d.findings.find((y) => y.id === findingId)!;
      x.status = status;
      if (status !== "ignored") delete x.ignoreReason;
    });
    rescore(f.scanId, findingId, from, status);
    const d = launchDb.read();
    return { finding: structuredClone(d.findings.find((x) => x.id === findingId)!), scan: structuredClone(d.scans.find((s) => s.id === f.scanId)!) };
  },

  downloadPdf: () => mockResponse(null),
  async setPublicLink(scanId, on) {
    await mockResponse(null);
    launchDb.write((d) => (d.scans.find((s) => s.id === scanId)!.publicLink = on));
  },
};

export const scanService: ScanService = USE_MOCKS ? mockScanService : httpScanService;
