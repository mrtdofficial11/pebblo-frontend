/** Wait a random 300-900 ms, like a real network call. */
export function fakeLatency(min = 300, max = 900): Promise<void> {
  // Unit tests run the mocks without waiting.
  if (import.meta.env.MODE === "test") return Promise.resolve();
  const ms = Math.round(min + Math.random() * (max - min));
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export type ForcedState = "none" | "loading" | "empty" | "error";
const KEY = "sr-dev-state";

export function readForcedState(): ForcedState {
  if (!import.meta.env.DEV) return "none";
  try {
    return (localStorage.getItem(KEY) as ForcedState | null) ?? "none";
  } catch {
    return "none";
  }
}

export function writeForcedState(state: ForcedState) {
  try {
    localStorage.setItem(KEY, state);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent("sr-dev-state", { detail: state }));
}

const never = <T,>() => new Promise<T>(() => {});

/** For actions (mutations): fake latency, fails only when errors are forced. */
export async function mockResponse<T>(value: T): Promise<T> {
  await fakeLatency();
  if (readForcedState() === "error") throw new Error("Mock error forced by the dev switch.");
  return structuredClone(value);
}

/**
 * For reads (queries): honours every forced state from the dev switch.
 * `empty` is what the screen gets when "empty" is forced.
 */
export async function mockQuery<T>(value: T, empty: T): Promise<T> {
  const forced = readForcedState();
  if (forced === "loading") return never<T>();
  await fakeLatency();
  if (forced === "error") throw new Error("Mock error forced by the dev switch.");
  return structuredClone(forced === "empty" ? empty : value);
}

export const newId = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 10)}`;

export const isoMinutesAgo = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
