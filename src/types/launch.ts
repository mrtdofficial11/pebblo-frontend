import type { Finding, Project, Scan } from "./index";

/** A scan with the project fields the lists and report need. */
export interface ScanRecord extends Scan {
  projectName: string;
  source: Project["source"];
  durationSec?: number;
  publicLink?: boolean;
}

/** Weekly automatic re-scan for one project (Pro and Agency plans). */
export interface RescanSchedule {
  projectId: string;
  enabled: boolean;
  /** 0 = Sunday … 6 = Saturday. Runs at 9:00 in the workspace time zone. */
  weekday: number;
  /** Notify when the score drops or a new critical finding appears. */
  alertOnDrop: boolean;
}

export interface ScanReport {
  scan: ScanRecord;
  findings: Finding[];
  history: ScanRecord[];
}

export type ImportSource = "github" | "gitlab" | "zip" | "lovable" | "bolt" | "replit" | "v0" | "cursor" | "emergent" | "base44";

export interface ImportInput {
  source: ImportSource;
  repoUrl?: string;
  fileName?: string;
  /** The picked zip, for uploading (API mode). */
  file?: File;
}

export interface ImportResult {
  framework: string;
  database: string;
  auth: string;
  payments: string;
  files: number;
  lines: number;
  found: string[];
}

export interface RepoOption {
  fullName: string;
  updatedAt: string;
  private: boolean;
}

export interface FixPlan {
  explanation: string;
  risk: "low" | "medium" | "high";
  riskReason: string;
  file: string;
  before: string;
  after: string;
  credits: number;
}

