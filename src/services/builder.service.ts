import { fakeLatency, mockQuery, mockResponse, newId, readForcedState } from "@/mocks/latency";
import { initialFiles, languageOf } from "@/mocks/builder/files";
import { initialHtml } from "@/mocks/builder/preview";
import { mockReply, type MockReply } from "@/mocks/builder/ai";
import { launchDb } from "@/mocks/launch/db";
import { storage } from "@/lib/storage";
import { db } from "@/mocks/db";
import { projectTemplate, templateDocument } from "@/content/template-documents";
import type { BuilderState, ChatMessage, Currency, FileNode, Snapshot, VersionEntry } from "@/types";
import { USE_MOCKS } from "@/lib/api-client";
import { httpBuilderService } from "./http/builder";

export type StreamEvent =
  | { type: "text"; chunk: string }
  | { type: "step"; label: string }
  | { type: "done"; reply: MockReply; /** Set when the server already charged the credits for this reply. */ charged?: { alertCrossed: number | null } };

export interface SendInput {
  text: string;
  mode: "plan" | "build";
  files: FileNode[];
  currency: Currency;
  /** Project instructions; the AI applies them to every reply. */
  instructions?: string;
  signal?: AbortSignal;
}

/** Contract for the builder backend (doc section 5: /projects/:id/messages, /files, /versions). */
export interface BuilderService {
  getState(projectId: string, projectName: string): Promise<BuilderState>;
  saveState(projectId: string, state: BuilderState): Promise<void>;
  sendMessage(projectId: string, input: SendInput): AsyncGenerator<StreamEvent>;
  getMessages(projectId: string): Promise<ChatMessage[]>;
  getFiles(projectId: string): Promise<FileNode[]>;
  saveFile(projectId: string, path: string, content: string): Promise<FileNode>;
  createFile(projectId: string, path: string): Promise<FileNode>;
  deleteFile(projectId: string, path: string): Promise<void>;
  getVersions(projectId: string): Promise<VersionEntry[]>;
  restoreVersion(projectId: string, versionId: string): Promise<Snapshot>;
  /** Records a version made outside the builder (for example an applied Launch Check fix). */
  addExternalVersion(projectId: string, summary: string): Promise<void>;
}

const key = (id: string) => `sr-builder-v1-${id}`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function makeVersion(kind: VersionEntry["kind"], summary: string, snapshot: Snapshot): VersionEntry {
  const labels = { ai: "AI edit", manual: "Manual edit", visual: "Visual edit", restore: "Restore" } as const;
  return {
    id: newId("v"),
    kind,
    label: labels[kind],
    summary,
    author: kind === "ai" ? "Pebblo AI" : "You",
    createdAt: new Date().toISOString(),
    snapshot: structuredClone(snapshot),
  };
}

function seed(projectId: string, name: string): BuilderState {
  const project = db.read().projects.find((p) => p.id === projectId);
  const templateId = project?.templateId ?? (["p_glow", "p_kirana", "p_portfolio", "p_team"].includes(projectId) ? projectTemplate(projectId, name) : undefined);
  const html = templateId ? templateDocument(templateId, name) : initialHtml(name);
  const files = templateId ? [
    { path: "index.html", content: html, language: "html" },
    { path: "README.md", content: `# ${name}\n\nA responsive, self-contained frontend starter. Open index.html to preview it.\n\nEdit index.html in the Code tab; saving updates the preview. Styles and demo interactions are included in this file.\n\nSample content and interactions run locally. Connect authentication, a database, and payment services before accepting real customers or transactions.`, language: "markdown" },
  ] : initialFiles(name);
  const shot = project?.startedFrom;
  const fromFigma = shot?.kind === "figma";
  const first = makeVersion("ai", shot ? `Created the first version from your ${fromFigma ? "Figma design" : "screenshot"}` : "Created the first version from your prompt", { files, html });
  first.createdAt = new Date(Date.now() - 3600_000).toISOString();
  const scan = launchDb.read().scans.find((s) => s.projectId === projectId && s.status === "completed");
  const welcome: ChatMessage = {
    id: newId("m"),
    role: "assistant",
    mode: "build",
    text: shot
      ? fromFigma
        ? `I built the first version of ${name} from your Figma design (${shot.fileName}). I used its frames for the page layout and kept its colours, fonts and spacing. Compare the preview with your design, then tell me what to change.`
        : `I built the first version of ${name} from your screenshot (${shot.fileName}), matching its layout, sections and colours as closely as I could. Compare the preview with your picture, then tell me what to change. Visual edit is the quickest way to fix text and colours.`
      : templateId ? `Your ${name} starter is ready, with a complete layout, sample content, and interactive elements. Explore the preview or edit index.html in the Code tab to make it your own. The demo uses local sample data; connect your services before going live.` : `I built the first version of ${name}: a home page, a services list and a booking form. Try asking for a contact form, new colours or online payments.`,
    steps: [
      ...(shot ? [{ label: fromFigma ? "Read your Figma frames and styles" : "Read your screenshot", status: "done" as const }, { label: fromFigma ? "Used its colours, fonts and spacing" : "Matched the layout and colours", status: "done" as const }] : []),
      ...(shot ? [] : [{ label: templateId ? "Loaded your selected design" : "Planned 4 screens", status: "done" as const }]),
      { label: `Created ${files.length} files`, status: "done" },
      { label: templateId ? "Added sample content and interactions" : "Ran checks", status: "done" },
    ],
    files: templateId ? ["index.html", "README.md"] : ["src/App.tsx", "src/components/BookingForm.tsx"],
    creditsUsed: 3,
    createdAt: first.createdAt,
  };
  // A screenshot start shows the user's picture (and note) as the first message.
  const opening: ChatMessage[] = shot
    ? [{ id: newId("m"), role: "user", mode: "build", text: shot.prompt?.trim() || (fromFigma ? `Build an app from my Figma design: ${shot.link ?? shot.fileName}` : "Build an app that looks like this screenshot."), image: shot.image, createdAt: first.createdAt }]
    : [];
  return {
    messages: [...opening, welcome],
    files,
    html,
    versions: [first],
    currentVersionId: first.id,
    logs: [
      { id: newId("l"), level: "info", message: "Vite dev server ready", source: "vite", at: first.createdAt },
      ...(templateId ? [] : [{ id: newId("l"), level: "warn" as const, message: "Secret-looking value found in src/lib/payments.ts", source: "src/lib/payments.ts:5", at: first.createdAt }]),
    ],
    check: scan
      ? {
          scanId: scan.id,
          score: scan.score ?? 0,
          counts: scan.counts ?? { critical: 0, high: 0, medium: 0, low: 0 },
          at: scan.startedAt,
        }
      : undefined,
    share: { publicLink: false, invites: [] },
    credits: 142,
  };
}

function load(projectId: string, name: string) {
  return storage.get<BuilderState | null>(key(projectId), null) ?? seed(projectId, name);
}

const mockBuilderService: BuilderService = {
  async getState(projectId, name) {
    const state = load(projectId, name);
    return mockQuery(state, seed(projectId, name));
  },
  async saveState(projectId, state) {
    await fakeLatency(150, 350);
    storage.set(key(projectId), state);
  },
  async *sendMessage(_projectId, { text, mode, files, currency, instructions, signal }) {
    await fakeLatency(400, 700);
    if (readForcedState() === "error") throw new Error("The AI service did not respond. No credits were used.");
    const reply = mockReply(text, mode, files, currency);
    const rule = instructions?.trim();
    if (rule) {
      const short = rule.split(/\r?\n/)[0].slice(0, 80);
      reply.text = `Following your project instructions (“${short}${rule.length > short.length ? "…" : ""}”). ${reply.text}`;
      reply.steps = ["Read your project instructions", ...reply.steps];
    }
    for (const word of reply.text.split(/(\s+)/)) {
      if (signal?.aborted) return;
      yield { type: "text", chunk: word };
      if (word.trim()) await sleep(30 + Math.random() * 30);
    }
    for (const label of reply.steps) {
      if (signal?.aborted) return;
      await sleep(350);
      yield { type: "step", label };
    }
    if (signal?.aborted) return;
    yield { type: "done", reply };
  },
  async getMessages(projectId) {
    return mockResponse(load(projectId, "").messages);
  },
  async getFiles(projectId) {
    return mockResponse(load(projectId, "").files);
  },
  async saveFile(_projectId, path, content) {
    return mockResponse({ path, content, language: languageOf(path) });
  },
  async createFile(_projectId, path) {
    return mockResponse({ path, content: "", language: languageOf(path) });
  },
  async deleteFile() {
    await mockResponse(null);
  },
  async getVersions(projectId) {
    return mockResponse(load(projectId, "").versions);
  },
  async restoreVersion(projectId, versionId) {
    const v = load(projectId, "").versions.find((x) => x.id === versionId);
    if (!v) throw new Error("Version not found.");
    return mockResponse(v.snapshot);
  },
  async addExternalVersion(projectId, summary) {
    const state = storage.get<BuilderState | null>(key(projectId), null);
    if (!state) return mockResponse(undefined);
    const v = makeVersion("ai", summary, { files: state.files, html: state.html });
    state.versions.unshift(v);
    state.currentVersionId = v.id;
    storage.set(key(projectId), state);
    return mockResponse(undefined);
  },
};

export const builderService: BuilderService = USE_MOCKS ? mockBuilderService : httpBuilderService;
