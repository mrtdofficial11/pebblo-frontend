import { create } from "zustand";
import type { User } from "@/types";

const FLAG = "sr-session";

const readFlag = () => {
  try {
    return localStorage.getItem(FLAG) === "1";
  } catch {
    return false;
  }
};

interface SessionState {
  /** The signed-in user, held in memory only. */
  user: User | null;
  /** localStorage flag: a session exists, so restore the user on reload. */
  hasSession: boolean;
  expired: boolean;
  signIn: (user: User) => void;
  setUser: (user: User) => void;
  signOut: () => void;
  expire: () => void;
}

export const useSession = create<SessionState>((set) => ({
  user: null,
  hasSession: readFlag(),
  expired: false,
  signIn: (user) => {
    localStorage.setItem(FLAG, "1");
    set({ user, hasSession: true, expired: false });
  },
  setUser: (user) => set({ user }),
  signOut: () => {
    localStorage.removeItem(FLAG);
    set({ user: null, hasSession: false, expired: false });
  },
  expire: () => set({ expired: true }),
}));

export const firstName = (user: User | null) => user?.name.split(" ")[0] ?? "there";
