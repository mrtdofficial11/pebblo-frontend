import { USE_MOCKS, api } from "@/lib/api-client";
import { fakeLatency } from "@/mocks/latency";

export type Health = "up" | "degraded" | "down";
export type IncidentImpact = "minor" | "major" | "critical";
export type IncidentStatus = "investigating" | "identified" | "monitoring" | "resolved";
export type StatusComponentId = "app" | "builder" | "checks" | "sites" | "email" | "billing";

export interface StatusDay {
  /** YYYY-MM-DD, UTC. */
  date: string;
  /** Share of minutes up (degraded counts as up); null before records began. */
  uptime: number | null;
  worst: Health | null;
  minutes: { up: number; degraded: number; down: number };
}

export interface StatusComponent {
  id: StatusComponentId;
  name: string;
  status: Health;
  /** Over the last 90 days; null with no records yet. */
  uptime: number | null;
  days: StatusDay[];
}

export interface Incident {
  id: string;
  title: string;
  impact: IncidentImpact;
  status: IncidentStatus;
  components: StatusComponentId[];
  createdAt: string;
  resolvedAt: string | null;
  /** Newest first. */
  updates: { id: string; status: IncidentStatus; body: string; createdAt: string }[];
}

export interface StatusPage {
  overall: Health;
  updatedAt: string;
  components: StatusComponent[];
  active: Incident[];
  past: Incident[];
}

export interface NewIncident {
  title: string;
  impact: IncidentImpact;
  status: Exclude<IncidentStatus, "resolved">;
  components: StatusComponentId[];
  message: string;
}

export interface IncidentUpdate {
  status: IncidentStatus;
  message: string;
  impact?: IncidentImpact;
  components?: StatusComponentId[];
}

/** Contract for the public status page and the staff incident editor. */
export interface StatusService {
  page(): Promise<StatusPage>;
  /** One line for the Help page. */
  get(): Promise<{ state: "operational" | "degraded" | "outage"; message: string }>;
  createIncident(input: NewIncident): Promise<{ id: string }>;
  addUpdate(incidentId: string, input: IncidentUpdate): Promise<void>;
  deleteIncident(incidentId: string): Promise<void>;
}

export const COMPONENT_NAMES: Record<StatusComponentId, string> = {
  app: "Dashboard and API",
  builder: "AI builder",
  checks: "Launch Check",
  sites: "Published apps",
  email: "Email",
  billing: "Billing",
};

export function summarize(page: StatusPage) {
  if (page.overall === "up") return { state: "operational" as const, message: "All systems normal" };
  const hit = page.components.filter((c) => c.status !== "up").map((c) => c.name);
  return { state: page.overall === "down" ? ("outage" as const) : ("degraded" as const), message: `${page.overall === "down" ? "Outage" : "Problems"}: ${hit.join(", ")}` };
}

const enc = encodeURIComponent;
const httpStatusService: StatusService = {
  page: () => api.get<StatusPage>("/status"),
  get: async () => summarize(await api.get<StatusPage>("/status")),
  createIncident: (input) => api.post<{ id: string }>("/status/incidents", input),
  addUpdate: async (id, input) => {
    await api.post(`/status/incidents/${enc(id)}/updates`, input);
  },
  deleteIncident: (id) => api.del(`/status/incidents/${enc(id)}`),
};

/** Mock mode: 90 days of made-up history, with one bad day, and incidents kept in memory for this tab. */
const DAY = 86_400_000;
const mockIncidents: Incident[] = [
  {
    id: "inc_mock_1",
    title: "Slow AI builder replies",
    impact: "minor",
    status: "resolved",
    components: ["builder"],
    createdAt: new Date(Date.now() - 12 * DAY).toISOString(),
    resolvedAt: new Date(Date.now() - 12 * DAY + 95 * 60_000).toISOString(),
    updates: [
      { id: "upd_m2", status: "resolved", body: "Replies are back to normal speed.", createdAt: new Date(Date.now() - 12 * DAY + 95 * 60_000).toISOString() },
      { id: "upd_m1", status: "investigating", body: "Builder replies are taking longer than usual. We are looking into it.", createdAt: new Date(Date.now() - 12 * DAY).toISOString() },
    ],
  },
];
function mockPage(): StatusPage {
  const now = Date.now();
  const open = mockIncidents.filter((i) => !i.resolvedAt);
  const components = (Object.keys(COMPONENT_NAMES) as StatusComponentId[]).map((id, n) => {
    const days: StatusDay[] = Array.from({ length: 90 }, (_, i) => {
      const date = new Date(now - (89 - i) * DAY).toISOString().slice(0, 10);
      if (i < 20) return { date, uptime: null, worst: null, minutes: { up: 0, degraded: 0, down: 0 } };
      const bad = id === "builder" && i === 77 ? 95 : id === "sites" && i === 51 ? 14 : 0;
      const up = 1440 - bad;
      return { date, uptime: up / 1440, worst: bad ? (bad > 30 ? "degraded" : "down") : "up", minutes: bad > 30 ? { up: 1345, degraded: 95, down: 0 } : { up, degraded: 0, down: bad } };
    });
    const status = open.filter((i) => i.components.includes(id)).reduce<Health>((w, i) => (i.impact === "critical" ? "down" : w === "down" ? w : "degraded"), "up");
    const total = days.reduce((s, d) => s + d.minutes.up + d.minutes.degraded + d.minutes.down, 0);
    const down = days.reduce((s, d) => s + d.minutes.down, 0);
    return { id, name: COMPONENT_NAMES[id], status, uptime: total ? (total - down) / total : null, days, n };
  });
  const rank = { up: 0, degraded: 1, down: 2 };
  return {
    overall: components.reduce<Health>((w, c) => (rank[c.status] > rank[w] ? c.status : w), "up"),
    updatedAt: new Date().toISOString(),
    components: components.map(({ n: _n, ...c }) => c),
    active: open,
    past: mockIncidents.filter((i) => i.resolvedAt),
  };
}
const mockStatusService: StatusService = {
  page: async () => {
    await fakeLatency(150, 350);
    return structuredClone(mockPage());
  },
  get: async () => summarize(await mockStatusService.page()),
  createIncident: async (input) => {
    await fakeLatency(200, 400);
    const at = new Date().toISOString();
    const id = `inc_${Math.random().toString(36).slice(2, 10)}`;
    mockIncidents.unshift({ id, title: input.title, impact: input.impact, status: input.status, components: input.components, createdAt: at, resolvedAt: null, updates: [{ id: `upd_${id}`, status: input.status, body: input.message, createdAt: at }] });
    return { id };
  },
  addUpdate: async (id, input) => {
    await fakeLatency(200, 400);
    const inc = mockIncidents.find((i) => i.id === id);
    if (!inc) throw new Error("That incident was not found.");
    const at = new Date().toISOString();
    inc.updates.unshift({ id: `upd_${Math.random().toString(36).slice(2, 10)}`, status: input.status, body: input.message, createdAt: at });
    inc.status = input.status;
    if (input.impact) inc.impact = input.impact;
    if (input.components) inc.components = input.components;
    inc.resolvedAt = input.status === "resolved" ? (inc.resolvedAt ?? at) : null;
  },
  deleteIncident: async (id) => {
    const i = mockIncidents.findIndex((x) => x.id === id);
    if (i >= 0) mockIncidents.splice(i, 1);
  },
};

export const statusService: StatusService = USE_MOCKS ? mockStatusService : httpStatusService;
