import { create } from "zustand";
import { toast } from "@/lib/toast";
import { builderService, makeVersion } from "@/services";
import { languageOf } from "@/mocks/builder/files";
import { newId } from "@/mocks/latency";
import { trackEvent } from "@/lib/analytics";
import { storage } from "@/lib/storage";

export const TIPS_KEY = "sr-builder-tips-done";
import { afterServerCharge, chargeCredits, creditsLeftNow, estimateCredits, notEnoughForFollowUp } from "./credits";
import type { BuilderState, ChatMessage, ConsoleLog, Currency, Device, Project, Snapshot, WorkspaceTab } from "@/types";
import { getStrings } from "@/i18n";

type PreviewStatus = "building" | "ready" | "error";

interface Ui {
  tab: WorkspaceTab;
  device: Device;
  visualEdit: boolean;
  previewStatus: PreviewStatus;
  previewError?: string;
  previewKey: number;
  saveStatus: "saved" | "saving";
  openTabs: string[];
  activeFile?: string;
  drafts: Record<string, string>;
  prevContents: Record<string, string>;
  showAiChanges: boolean;
  instructionsOpen: boolean;
  /** First-time tips in the chat panel; hidden for good once dismissed. */
  tipsOpen: boolean;
  undo: Snapshot[];
  redo: Snapshot[];
  streamingId?: string;
  /** Text queued into the composer from elsewhere (Fix with AI, suggestions). */
  composerSeed?: { text: string; send: boolean; nonce: number };
  /** Messages sent while the AI was working. They run in order once it finishes. */
  followUps: FollowUp[];
}

export interface FollowUp {
  id: string;
  text: string;
  mode: "plan" | "build";
  currency: Currency;
}

interface Store extends Ui {
  project?: Project;
  s?: BuilderState;
  init: (project: Project, state: BuilderState) => void;
  reset: () => void;
  set: (patch: Partial<Ui>) => void;
  setProject: (project: Project) => void;
  update: (fn: (s: BuilderState) => void) => void;
  commit: (next: Snapshot, kind: "ai" | "manual" | "visual", summary: string) => void;
  undoStep: () => void;
  redoStep: () => void;
  restore: (versionId: string) => void;
  log: (level: ConsoleLog["level"], message: string, source?: string) => void;
  triggerError: (message?: string) => void;
  send: (text: string, mode: "plan" | "build", currency: Currency) => Promise<void>;
  stop: () => void;
  /** Send while the AI is working: noted on the running reply, then run next. */
  followUp: (text: string, mode: "plan" | "build", currency: Currency) => void;
  removeFollowUp: (id: string) => void;
  ask: (text: string, send?: boolean) => void;
  openFile: (path: string) => void;
  closeFile: (path: string) => void;
  saveFile: (path: string) => void;
}

const initialUi: Ui = {
  tab: "preview",
  device: "desktop",
  visualEdit: false,
  previewStatus: "ready",
  previewKey: 0,
  saveStatus: "saved",
  openTabs: ["src/App.tsx"],
  activeFile: "src/App.tsx",
  drafts: {},
  prevContents: {},
  showAiChanges: false,
  instructionsOpen: false,
  tipsOpen: !storage.get<boolean>(TIPS_KEY, false),
  undo: [],
  redo: [],
  followUps: [],
};

let saveTimer: ReturnType<typeof setTimeout> | undefined;
let abort: AbortController | undefined;

const snap = (s: BuilderState): Snapshot => structuredClone({ files: s.files, html: s.html });

export const useBuilder = create<Store>((set, get) => {
  const persist = () => {
    const { project, s } = get();
    if (!project || !s) return;
    set({ saveStatus: "saving" });
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      builderService.saveState(project.id, get().s!).then(() => set({ saveStatus: "saved" }));
    }, 500);
  };

  const refreshPreview = () => {
    set({ previewStatus: "building" });
    setTimeout(() => set((st) => ({ previewStatus: "ready", previewKey: st.previewKey + 1 })), 900);
  };

  return {
    ...initialUi,
    init: (project, state) => {
      const activeFile = state.files.some((f) => f.path === "src/App.tsx") ? "src/App.tsx" : state.files[0]?.path;
      set({ ...initialUi, tipsOpen: !storage.get<boolean>(TIPS_KEY, false), project, s: state, activeFile, openTabs: activeFile ? [activeFile] : [] });
    },
    reset: () => {
      abort?.abort();
      set({ ...initialUi, project: undefined, s: undefined });
    },
    set: (patch) => set(patch),
    setProject: (project) => set({ project }),
    update: (fn) => {
      const s = get().s;
      if (!s) return;
      const next = structuredClone(s);
      fn(next);
      set({ s: next });
      persist();
    },
    commit: (next, kind, summary) => {
      const { s } = get();
      if (!s) return;
      const before = snap(s);
      if (s.html.includes('name="pebblo-template"')) {
        next = { ...next, files: next.files.map((f) => f.path === "index.html" ? { ...f, content: next.html } : f) };
      }
      const version = makeVersion(kind, summary, next);
      set((st) => ({ undo: [...st.undo, before].slice(-30), redo: [] }));
      get().update((d) => {
        d.files = next.files;
        d.html = next.html;
        d.versions.unshift(version);
        d.versions = d.versions.slice(0, 40);
        d.currentVersionId = version.id;
      });
      if (next.html !== before.html) refreshPreview();
    },
    undoStep: () => {
      const { undo, s } = get();
      const prev = undo.at(-1);
      if (!prev || !s) return;
      set((st) => ({ undo: st.undo.slice(0, -1), redo: [...st.redo, snap(s)] }));
      get().update((d) => Object.assign(d, prev));
      refreshPreview();
    },
    redoStep: () => {
      const { redo, s } = get();
      const next = redo.at(-1);
      if (!next || !s) return;
      set((st) => ({ redo: st.redo.slice(0, -1), undo: [...st.undo, snap(s)] }));
      get().update((d) => Object.assign(d, next));
      refreshPreview();
    },
    restore: (versionId) => {
      const v = get().s?.versions.find((x) => x.id === versionId);
      if (!v) return;
      get().commit(v.snapshot, "manual", getStrings().builderChat.store.restored(v.summary));
      get().update((d) => {
        d.versions[0].kind = "restore";
        d.versions[0].label = getStrings().builderChat.store.restore;
      });
    },
    log: (level, message, source) =>
      get().update((d) => {
        d.logs.push({ id: newId("l"), level, message, source, at: new Date().toISOString() });
        d.logs = d.logs.slice(-200);
      }),
    triggerError: (message = "TypeError: Cannot read properties of undefined (reading 'name')") => {
      get().log("error", message, "src/components/BookingForm.tsx:5");
      set({ previewStatus: "error", previewError: message });
    },
    ask: (text, send = false) => set({ composerSeed: { text, send, nonce: Date.now() } }),
    stop: () => {
      abort?.abort();
      const id = get().streamingId;
      set({ streamingId: undefined });
      if (id)
        get().update((d) => {
          const m = d.messages.find((x) => x.id === id);
          if (m) {
            const note = getStrings().builderChat.store.stopped;
            m.text += m.text ? `\n\n(${note})` : note;
          }
        });
    },
    send: async (text, mode, currency) => {
      const { project, s } = get();
      if (!project || !s || get().streamingId) return;
      const user: ChatMessage = { id: newId("m"), role: "user", text, mode, createdAt: new Date().toISOString() };
      const reply: ChatMessage = { id: newId("m"), role: "assistant", text: "", mode, steps: [], createdAt: new Date().toISOString() };
      get().update((d) => d.messages.push(user, reply));
      set({ streamingId: reply.id });
      const ctrl = (abort = new AbortController());
      let spending: Promise<void> = Promise.resolve();
      const patch = (fn: (m: ChatMessage) => void) =>
        set((st) => {
          if (!st.s) return {};
          const messages = st.s.messages.map((m) => (m.id === reply.id ? (() => { const c = { ...m, steps: [...(m.steps ?? [])] }; fn(c); return c; })() : m));
          return { s: { ...st.s, messages } };
        });
      try {
        for await (const ev of builderService.sendMessage(project.id, { text, mode, files: s.files, currency, instructions: s.instructions, signal: ctrl.signal })) {
          if (ev.type === "text") patch((m) => (m.text += ev.chunk));
          else if (ev.type === "step") patch((m) => m.steps!.push({ label: ev.label, status: "done" }));
          else {
            const r = ev.reply;
            const cur = get().s!;
            const files = structuredClone(cur.files);
            const prev: Record<string, string> = {};
            for (const [path, content] of Object.entries(r.edits)) {
              const existing = files.find((f) => f.path === path);
              prev[path] = existing?.content ?? "";
              if (existing) Object.assign(existing, { content, changedByAi: true });
              else files.push({ path, content, language: languageOf(path), changedByAi: true });
            }
            patch((m) => {
              m.files = Object.keys(r.edits);
              m.creditsUsed = r.credits;
              m.suggestions = r.suggestions;
            });
            // One shared balance: charge the account, then refresh the top bar and billing.
            spending = ev.charged ? afterServerCharge(ev.charged.alertCrossed) : chargeCredits(r.credits);
            if (mode === "build" && (Object.keys(r.edits).length || r.html)) {
              set({ prevContents: prev });
              get().commit({ files, html: r.html ? r.html(cur.html) : cur.html }, "ai", r.summary);
              // A fix request clears a crashed preview and rebuilds it.
              if (get().previewStatus === "error" && /fix|error/i.test(text)) {
                set({ previewError: undefined });
                refreshPreview();
              }
            }
            trackEvent("builder_message", { mode, credits: r.credits });
          }
        }
      } catch (e) {
        patch((m) => (m.text = e instanceof Error ? e.message : getStrings().builderChat.store.failedText));
        toast.error(getStrings().builderChat.store.failed);
      } finally {
        // A newer request may already be streaming (Run now), so only clear our own.
        if (get().streamingId === reply.id) set({ streamingId: undefined });
        persist();
        const next = get().followUps[0];
        if (next && !ctrl.signal.aborted && !get().streamingId) {
          // Check the fresh balance (after this reply's charge) before running the next one.
          await spending.catch(() => undefined);
          const [left, cost] = [await creditsLeftNow(), estimateCredits(next.text, next.mode)];
          if (left < cost) notEnoughForFollowUp(cost, left);
          else if (!get().streamingId) {
            set((st) => ({ followUps: st.followUps.filter((f) => f.id !== next.id) }));
            void get().send(next.text, next.mode, next.currency);
          }
        }
      }
    },
    followUp: (text, mode, currency) => {
      const id = get().streamingId;
      set((st) => ({ followUps: [...st.followUps, { id: newId("fu"), text, mode, currency }] }));
      if (id)
        set((st) => (!st.s ? {} : { s: { ...st.s, messages: st.s.messages.map((m) => (m.id === id ? { ...m, steps: [...(m.steps ?? []), { label: getStrings().builderChat.store.gotFollowUp(text.length > 60 ? `${text.slice(0, 57)}…` : text), status: "done" as const }] } : m)) } }));
    },
    removeFollowUp: (id) => set((st) => ({ followUps: st.followUps.filter((f) => f.id !== id) })),
    openFile: (path) => set((st) => ({ tab: "code", activeFile: path, openTabs: st.openTabs.includes(path) ? st.openTabs : [...st.openTabs, path] })),
    closeFile: (path) =>
      set((st) => {
        const openTabs = st.openTabs.filter((p) => p !== path);
        const drafts = { ...st.drafts };
        delete drafts[path];
        return { openTabs, drafts, activeFile: st.activeFile === path ? openTabs.at(-1) : st.activeFile };
      }),
    saveFile: (path) => {
      const { s, drafts } = get();
      const draft = drafts[path];
      if (!s || draft === undefined) return;
      const files = s.files.map((f) => (f.path === path ? { ...f, content: draft, changedByAi: false } : f));
      const nextDrafts = { ...drafts };
      delete nextDrafts[path];
      set({ drafts: nextDrafts });
      const html = path === "index.html" && s.html.includes('name="pebblo-template"') ? draft : s.html;
      get().commit({ files, html }, "manual", getStrings().builderChat.store.edited(path));
      toast.success(getStrings().builderChat.store.saved, { description: path });
    },
  };
});

export const useHasUnsaved = () => useBuilder((st) => Object.keys(st.drafts).length > 0);
