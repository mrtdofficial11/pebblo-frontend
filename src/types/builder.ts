import type { ChatMessage, FileNode, Severity, Version } from "./index";

/* ---------- Builder workspace (B2) ---------- */

export type Device = "desktop" | "tablet" | "mobile";
export type WorkspaceTab = "preview" | "code" | "database" | "check" | "console";

/** A full copy of the project's files and preview, kept per version. */
export interface Snapshot {
  files: FileNode[];
  html: string;
}

export interface VersionEntry extends Version {
  author: string;
  snapshot: Snapshot;
}

export interface ConsoleLog {
  id: string;
  level: "info" | "warn" | "error";
  message: string;
  source?: string;
  at: string;
}

export interface DbColumn {
  name: string;
  type: string;
  key?: "primary" | "foreign";
  nullable?: boolean;
}

export interface DbTable {
  name: string;
  rls: boolean;
  columns: DbColumn[];
  rows: Record<string, string | number | boolean | null>[];
  policies: { name: string; command: "select" | "insert" | "update" | "delete" | "all"; using: string }[];
}

export interface SupabaseProject {
  ref: string;
  name: string;
  region: string;
}

export interface CheckSummary {
  scanId: string;
  score: number;
  counts: Record<Severity, number>;
  at: string;
}

export interface BuilderState {
  messages: ChatMessage[];
  files: FileNode[];
  html: string;
  versions: VersionEntry[];
  currentVersionId: string;
  logs: ConsoleLog[];
  check?: CheckSummary;
  github?: { repo: string; sync: "synced" | "ahead" | "behind"; lastSync: string };
  supabase?: { projectRef: string };
  publish?: { url: string; at: string };
  share: { publicLink: boolean; invites: { email: string; role: "viewer" | "editor" }[] };
  credits: number;
  /** Project instructions the AI follows on every message. */
  instructions?: string;
}
