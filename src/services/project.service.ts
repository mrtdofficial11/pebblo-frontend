import { db } from "@/mocks/db";
import { mockQuery, mockResponse, newId } from "@/mocks/latency";
import type { Project, RecentPrompt } from "@/types";
import { templateIds } from "@/content/template-documents";
import { USE_MOCKS } from "@/lib/api-client";
import { httpProjectService } from "./http/projects";

export interface CreateProjectInput {
  templateId?: string;
  startedFrom?: Project["startedFrom"];
  name?: string;
  prompt?: string;
  platform?: "web" | "pwa";
  planFirst?: boolean;
}

export interface ProjectService {
  list(): Promise<Project[]>;
  get(id: string): Promise<Project | null>;
  create(input: CreateProjectInput): Promise<Project>;
  rename(id: string, name: string): Promise<Project>;
  update(id: string, patch: Partial<Omit<Project, "id">>): Promise<Project>;
  duplicate(id: string): Promise<Project>;
  remove(id: string): Promise<void>;
  exportZip(id: string): Promise<{ fileName: string }>;
  recentPrompts(): Promise<RecentPrompt[]>;
}

const ADJ = ["Bright", "Swift", "Quiet", "Lucky", "Sunny", "Bold", "Clever", "Happy"];
const NOUN = ["Mango", "Lotus", "Comet", "Harbor", "Falcon", "Maple", "Pebble", "Orbit"];
const friendlyName = () =>
  `${ADJ[Math.floor(Math.random() * ADJ.length)]} ${NOUN[Math.floor(Math.random() * NOUN.length)]}`;

const byUpdated = (a: Project, b: Project) => b.updatedAt.localeCompare(a.updatedAt);

const mockProjectService: ProjectService = {
  async list() {
    return mockQuery([...db.read().projects].sort(byUpdated), []);
  },
  async get(id) {
    return mockQuery(db.read().projects.find((p) => p.id === id) ?? null, null);
  },
  async create({ name, prompt, templateId, startedFrom }) {
    if (templateId && !templateIds.includes(templateId)) throw new Error("Unknown template.");
    await mockResponse(null);
    const project: Project = {
      id: newId("p"),
      templateId,
      startedFrom,
      name: name?.trim() || friendlyName(),
      workspaceId: "ws_main",
      source: "built",
      status: "draft",
      updatedAt: new Date().toISOString(),
    };
    db.write((d) => {
      d.projects.unshift(project);
      if (prompt?.trim()) {
        d.recentPrompts.unshift({ id: newId("r"), text: prompt.trim(), at: project.updatedAt });
        d.recentPrompts = d.recentPrompts.slice(0, 5);
      }
    });
    return structuredClone(project);
  },
  async rename(id, name) {
    await mockResponse(null);
    db.write((d) => {
      const p = d.projects.find((x) => x.id === id);
      if (p) Object.assign(p, { name, updatedAt: new Date().toISOString() });
    });
    const p = db.read().projects.find((x) => x.id === id);
    if (!p) throw new Error("Project not found.");
    return structuredClone(p);
  },
  async update(id, patch) {
    await mockResponse(null);
    db.write((d) => {
      const p = d.projects.find((x) => x.id === id);
      if (p) Object.assign(p, patch, { updatedAt: new Date().toISOString() });
    });
    const p = db.read().projects.find((x) => x.id === id);
    if (!p) throw new Error("Project not found.");
    return structuredClone(p);
  },
  async duplicate(id) {
    await mockResponse(null);
    const src = db.read().projects.find((p) => p.id === id);
    if (!src) throw new Error("Project not found.");
    const copy: Project = {
      ...structuredClone(src),
      id: newId("p"),
      name: `${src.name} (copy)`,
      status: "draft",
      liveUrl: undefined,
      updatedAt: new Date().toISOString(),
    };
    db.write((d) => {
      d.projects.unshift(copy);
    });
    return copy;
  },
  async remove(id) {
    await mockResponse(null);
    db.write((d) => {
      d.projects = d.projects.filter((p) => p.id !== id);
    });
  },
  async exportZip(id) {
    const p = db.read().projects.find((x) => x.id === id);
    return mockResponse({ fileName: `${(p?.name ?? "project").toLowerCase().replace(/\s+/g, "-")}.zip` });
  },
  async recentPrompts() {
    return mockQuery(db.read().recentPrompts, []);
  },
};

export const projectService: ProjectService = USE_MOCKS ? mockProjectService : httpProjectService;
