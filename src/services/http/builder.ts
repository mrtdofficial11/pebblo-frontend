import { api, apiStream, ApiError, orNull } from "@/lib/api-client";
import { templateDocument } from "@/content/template-documents";
import { languageOf } from "@/mocks/builder/files";
import { newId } from "@/mocks/latency";
import type { BuilderState, ChatMessage, FileNode, Project } from "@/types";
import type { MockReply } from "@/mocks/builder/ai";
import { makeVersion, type BuilderService, type StreamEvent } from "../builder.service";

const path = (id: string) => `/projects/${encodeURIComponent(id)}`;

/** A blank page until the AI builds the first version. */
const blankPage = (name: string) => `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(name)}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#f8fafc;color:#334155}main{text-align:center;padding:2rem}h1{font-size:1.75rem;margin:0 0 .5rem}</style></head>
<body><main><h1>${escapeHtml(name)}</h1><p>Your app will appear here. Describe it in the chat to start.</p></main></body>
</html>
`;

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** The first workspace for a project with nothing saved yet: its template, or a blank page. */
function starter(project: Project | null, name: string): BuilderState {
  const html = project?.templateId ? templateDocument(project.templateId, name) : blankPage(name);
  const files: FileNode[] = [{ path: "index.html", content: html, language: "html" }];
  const first = makeVersion("ai", project?.templateId ? "Started from a template" : "Started the project", { files, html });
  const welcome: ChatMessage = {
    id: newId("m"),
    role: "assistant",
    mode: "build",
    text: project?.templateId
      ? `Your ${name} starter is ready. Tell me what to change, or ask for new pages and features.`
      : `Tell me what to build for ${name}. For example: "A booking site for my salon with a services list and UPI payments."`,
    createdAt: first.createdAt,
  };
  return { messages: [welcome], files, html, versions: [first], currentVersionId: first.id, logs: [], share: { publicLink: false, invites: [] }, credits: 0 };
}

type DoneData = { reply: Omit<MockReply, "html"> & { previewHtml?: string }; alertCrossed: number | null };

export const httpBuilderService: BuilderService = {
  async getState(projectId, name) {
    const saved = await orNull(api.get<BuilderState>(`${path(projectId)}/builder`));
    if (saved) return saved;
    const project = await orNull(api.get<Project>(path(projectId)));
    return starter(project, project?.name ?? name);
  },
  saveState: (projectId, state) => api.put<void>(`${path(projectId)}/builder`, state),

  async *sendMessage(projectId, { text, mode, files, currency, instructions, signal }): AsyncGenerator<StreamEvent> {
    const body = { text, mode, currency, instructions, files: files.map((f) => ({ path: f.path, content: f.content })) };
    for await (const { event, data } of apiStream(`${path(projectId)}/messages`, body, signal)) {
      if (event === "text") yield { type: "text", chunk: (data as { chunk: string }).chunk };
      else if (event === "step") yield { type: "step", label: (data as { label: string }).label };
      else if (event === "done") {
        const { reply, alertCrossed } = data as DoneData;
        const { previewHtml, ...rest } = reply;
        yield { type: "done", reply: { ...rest, ...(previewHtml ? { html: () => previewHtml } : {}) }, charged: { alertCrossed } };
      } else if (event === "error") {
        const err = data as { code: string; message: string };
        throw new ApiError(502, err.code, err.message);
      }
    }
  },

  getMessages: async (projectId) => (await httpBuilderService.getState(projectId, "")).messages,
  getFiles: async (projectId) => (await httpBuilderService.getState(projectId, "")).files,
  getVersions: async (projectId) => (await httpBuilderService.getState(projectId, "")).versions,
  /** File edits are saved with the whole workspace (saveState); these return the new file for the editor. */
  saveFile: async (_projectId, p, content) => ({ path: p, content, language: languageOf(p) }),
  createFile: async (_projectId, p) => ({ path: p, content: "", language: languageOf(p) }),
  deleteFile: async () => undefined,
  async restoreVersion(projectId, versionId) {
    const v = (await httpBuilderService.getState(projectId, "")).versions.find((x) => x.id === versionId);
    if (!v) throw new ApiError(404, "not_found", "That version was not found.");
    return v.snapshot;
  },
  async addExternalVersion(projectId, summary) {
    const state = await orNull(api.get<BuilderState>(`${path(projectId)}/builder`));
    if (!state) return;
    const v = makeVersion("ai", summary, { files: state.files, html: state.html });
    await api.put<void>(`${path(projectId)}/builder`, { ...state, versions: [v, ...state.versions], currentVersionId: v.id });
  },
};
