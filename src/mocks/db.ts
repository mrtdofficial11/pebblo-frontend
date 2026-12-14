import type { Project, RecentPrompt, User } from "@/types";
import { storage } from "@/lib/storage";
import { mockProjects, mockRecentPrompts, mockUser } from "./data";

/**
 * Tiny in-browser "database" for the mock services. State is kept in
 * localStorage so changes survive a reload. Only services touch this file.
 */
interface DbShape {
  user: User;
  projects: Project[];
  recentPrompts: RecentPrompt[];
}

const KEY = "sr-mock-db-v1";

function load(): DbShape {
  return storage.get<DbShape>(KEY, {
    user: mockUser,
    projects: mockProjects,
    recentPrompts: mockRecentPrompts,
  });
}

let state = load();

export const db = {
  read: () => state,
  write(update: (draft: DbShape) => void) {
    const next = structuredClone(state);
    update(next);
    state = next;
    storage.set(KEY, state);
  },
  reset() {
    localStorage.removeItem(KEY);
    state = load();
  },
};
