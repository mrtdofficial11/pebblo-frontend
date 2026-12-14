import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AppUiState {
  sidebarCollapsed: boolean;
  projectsView: "grid" | "list";
  workspaceId: string;
  paletteOpen: boolean;
  shortcutsOpen: boolean;
  toggleSidebar: () => void;
  setProjectsView: (v: "grid" | "list") => void;
  setWorkspace: (id: string) => void;
  setPaletteOpen: (open: boolean) => void;
  setShortcutsOpen: (open: boolean) => void;
}

export const useAppUi = create<AppUiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      projectsView: "grid",
      workspaceId: "ws_main",
      paletteOpen: false,
      shortcutsOpen: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setProjectsView: (projectsView) => set({ projectsView }),
      setWorkspace: (workspaceId) => set({ workspaceId }),
      setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
      setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
    }),
    {
      name: "sr-app-ui",
      partialize: (s) => ({ sidebarCollapsed: s.sidebarCollapsed, projectsView: s.projectsView, workspaceId: s.workspaceId }),
    },
  ),
);
