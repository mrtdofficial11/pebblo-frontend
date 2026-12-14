import { mockQuery, mockResponse, newId, fakeLatency } from "@/mocks/latency";
import { mockTables, supabaseProjects } from "@/mocks/builder/database";
import type { DbTable, SupabaseProject } from "@/types";
import { site } from "@/config/site";
import { USE_MOCKS } from "@/lib/api-client";
import { httpPublishService } from "./http/publish";

/* ---------- Database (Supabase) ---------- */

export interface DatabaseService {
  listSupabaseProjects(): Promise<SupabaseProject[]>;
  connect(projectId: string, ref: string): Promise<{ projectRef: string }>;
  getTables(projectId: string): Promise<DbTable[]>;
}
export const databaseService: DatabaseService = {
  listSupabaseProjects: () => mockResponse(supabaseProjects),
  connect: (_id, ref) => mockResponse({ projectRef: ref }),
  getTables: () => mockQuery(mockTables, []),
};

/* ---------- Publishing ---------- */

const takenSubdomains = ["glow", "salon", "shop", "app", "test", "demo"];

export type PublishTarget = { kind: "sub"; subdomain: string } | { kind: "custom"; domain: string };
export interface DnsRecord { type: string; name: string; value: string }
export interface DomainState {
  domain: string;
  status: "pending" | "verified";
  records: DnsRecord[];
  /** What the last DNS check found (API mode). */
  lastCheck?: { ownership: "ok" | "missing"; routing: "ok" | "missing" | "wrong"; found?: string };
}
export interface SiteDeploy { id: string; createdAt: string; summary: string | null; live: boolean }
export interface SiteInfo {
  live: boolean;
  url: string | null;
  subdomain: string | null;
  /** Apps live at <name>.<sitesDomain>. */
  sitesDomain: string;
  domain: DomainState | null;
  deploys: SiteDeploy[];
}

export interface PublishService {
  getSite(projectId: string): Promise<SiteInfo>;
  checkSubdomain(name: string, projectId?: string): Promise<{ available: boolean; reason?: string }>;
  /** Registers the domain and returns the DNS records to add. */
  connectDomain(projectId: string, domain: string): Promise<DomainState>;
  verifyDomain(projectId: string, domain: string): Promise<DomainState>;
  publish(projectId: string, target: PublishTarget, onStep: (step: number) => void): Promise<{ url: string }>;
  unpublish(projectId: string): Promise<void>;
  rollback(projectId: string, deployId: string): Promise<{ url: string | null }>;
  /** True when the server sets the project's status and address itself (API mode). */
  serverUpdatesProject: boolean;
}

const mockRecords = (projectId: string, domain: string): DnsRecord[] => [
  { type: "CNAME", name: domain.split(".")[0] === "www" ? "www" : "@", value: `cname.${site.appsDomain}` },
  { type: "TXT", name: "_pebblo", value: `verify=${projectId}` },
];

const mockPublishService: PublishService = {
  serverUpdatesProject: false,
  async getSite() {
    return mockResponse({ live: false, url: null, subdomain: null, sitesDomain: site.appsDomain, domain: null, deploys: [] });
  },
  async checkSubdomain(name) {
    await fakeLatency(250, 500);
    return { available: !takenSubdomains.includes(name.toLowerCase()) };
  },
  async connectDomain(projectId, domain) {
    return mockResponse({ domain, status: "pending" as const, records: mockRecords(projectId, domain) });
  },
  async verifyDomain(projectId, domain) {
    await fakeLatency(900, 1400);
    return { domain, status: "verified", records: mockRecords(projectId, domain) };
  },
  async publish(_projectId, target, onStep) {
    for (let i = 0; i < 4; i++) {
      onStep(i);
      await fakeLatency(700, 1100);
    }
    return mockResponse({ url: `https://${target.kind === "sub" ? `${target.subdomain}.${site.appsDomain}` : target.domain}` });
  },
  async unpublish() {
    await mockResponse(null);
  },
  async rollback() {
    return mockResponse({ url: null });
  },
};

export const publishService: PublishService = USE_MOCKS ? mockPublishService : httpPublishService;

/* ---------- GitHub ---------- */

export interface GitHubService {
  connect(): Promise<{ account: string }>;
  listRepos(): Promise<string[]>;
  link(repo: string): Promise<{ repo: string; sync: "synced"; lastSync: string }>;
  sync(repo: string): Promise<{ sync: "synced"; lastSync: string }>;
}
export const githubService: GitHubService = {
  connect: () => mockResponse({ account: "aarav-mehta" }),
  listRepos: () => mockResponse(["aarav-mehta/glow-salon", "aarav-mehta/portfolio", "aarav-mehta/kirana-shop"]),
  link: (repo) => mockResponse({ repo, sync: "synced" as const, lastSync: new Date().toISOString() }),
  sync: () => mockResponse({ sync: "synced" as const, lastSync: new Date().toISOString() }),
};

/* ---------- Sharing ---------- */

export interface ShareService {
  setPublicLink(projectId: string, on: boolean): Promise<{ url: string | null }>;
  invite(projectId: string, email: string, role: "viewer" | "editor"): Promise<{ id: string }>;
}
export const shareService: ShareService = {
  setPublicLink: (projectId, on) => mockResponse({ url: on ? `https://preview.${site.appsDomain}/${projectId}` : null }),
  invite: () => mockResponse({ id: newId("inv") }),
};
