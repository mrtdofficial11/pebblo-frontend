import { create } from "zustand";
import { persist } from "zustand/middleware";
import { isEnabled } from "@/config/flags";
import { en, type Strings } from "./en";
import { hi } from "./hi";

export type Language = "en" | "hi";

/** Static English strings, for code outside React and for the marketing site. */
export const t: Strings = en;

export const useLanguage = create<{ language: Language; setLanguage: (l: Language) => void }>()(
  persist((set) => ({ language: "en", setLanguage: (language) => set({ language }) }), { name: "sr-language" }),
);

function merge<T extends Record<string, unknown>>(base: T, over: Record<string, unknown>): T {
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(over)) {
    out[k] = v && typeof v === "object" && !Array.isArray(v) && typeof base[k] === "object" ? merge(base[k] as Record<string, unknown>, v as Record<string, unknown>) : v;
  }
  return out as T;
}

const hindi = merge(en as unknown as Record<string, unknown>, hi as unknown as Record<string, unknown>) as unknown as Strings;

const pick = (language: Language): Strings => (language === "hi" && isEnabled("hindi") ? hindi : en);

/** Strings in the user's language. Hindi only applies when the `hindi` flag is on. */
export function useStrings(): Strings {
  return pick(useLanguage((s) => s.language));
}

/** Same as useStrings, for code outside React (stores, toasts from helpers). */
export const getStrings = (): Strings => pick(useLanguage.getState().language);

export type { Strings } from "./en";
