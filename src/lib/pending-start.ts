/**
 * What a visitor typed into the landing page prompt box. It survives sign-up
 * (sessionStorage) so the app can open with their idea already filled in.
 */
export interface PendingStart {
  kind: "build" | "fix";
  text: string;
}

const KEY = "sr-pending-start";

export function savePendingStart(start: PendingStart) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(start));
  } catch {
    /* storage may be unavailable */
  }
}

export function peekPendingStart(): PendingStart | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as PendingStart) : null;
  } catch {
    return null;
  }
}

/** Read once and clear, so the idea is only filled in the first time. */
export function takePendingStart(kind: PendingStart["kind"]): string | null {
  const p = peekPendingStart();
  if (!p || p.kind !== kind) return null;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  return p.text;
}

/** Where the app should open for a pending start, if there is one. */
export function pendingStartPath(): string | null {
  const p = peekPendingStart();
  if (!p) return null;
  return p.kind === "build" ? "/app/new" : "/app/import";
}
