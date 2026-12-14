import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Build a link into the web app, honouring VITE_APP_URL. */
export function appUrl(path = ""): string {
  const base = (import.meta.env.VITE_APP_URL ?? "/app").replace(/\/$/, "");
  return `${base}${path}`;
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
