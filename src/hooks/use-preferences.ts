import { create } from "zustand";
import { persist } from "zustand/middleware";
import { detectCurrency } from "@/lib/currency";
import { offeredCurrency } from "@/config/sales";
import type { BillingCycle, Currency } from "@/types";

export type Theme = "system" | "light" | "dark";

interface PreferencesState {
  theme: Theme;
  currency: Currency;
  cycle: BillingCycle;
  dismissedAnnouncement?: string;
  cookieChoice?: "all" | "essential";
  density: "comfortable" | "compact";
  reducedMotion: boolean;
  setAppearance: (a: { density: "comfortable" | "compact"; reducedMotion: boolean }) => void;
  setTheme: (theme: Theme) => void;
  setCurrency: (currency: Currency) => void;
  setCycle: (cycle: BillingCycle) => void;
  dismissAnnouncement: (id: string) => void;
  setCookieChoice: (choice: "all" | "essential") => void;
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: "system",
      currency: detectCurrency(),
      cycle: "monthly",
      density: "comfortable",
      reducedMotion: false,
      setAppearance: (a) => set(a),
      setTheme: (theme) => {
        applyTheme(theme);
        set({ theme });
      },
      setCurrency: (currency) => set({ currency: offeredCurrency(currency) }),
      setCycle: (cycle) => set({ cycle }),
      dismissAnnouncement: (id) => set({ dismissedAnnouncement: id }),
      setCookieChoice: (cookieChoice) => set({ cookieChoice }),
    }),
    {
      name: "sr-preferences",
      // A currency saved before it stopped being offered (USD while selling in INR only) falls back.
      merge: (saved, current) => {
        const s = (saved ?? {}) as Partial<PreferencesState>;
        return { ...current, ...s, currency: offeredCurrency(s.currency ?? current.currency) };
      },
      onRehydrateStorage: () => (state) => state && applyTheme(state.theme),
    },
  ),
);

export function applyTheme(theme: Theme) {
  const dark =
    theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  try {
    localStorage.setItem("sr-theme", theme);
  } catch {
    /* ignore */
  }
}

export const isDarkNow = () => document.documentElement.classList.contains("dark");
