import { useSession } from "@/hooks/use-session";
import { showEmailUnverified } from "@/lib/toast";

/**
 * Talks to the Pebblo backend (pebblo-backend). Sends the session cookie, parses JSON and
 * turns `{ error: { code, message } }` responses into ApiError, whose message is safe to show.
 */

/** True unless VITE_USE_MOCKS is exactly "false". Tests and the default dev server use mocks. */
export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS !== "false";

export const API_URL = ((import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:4000/api/v1").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Auth calls answer 401 for a wrong password; that is not an expired session. */
const AUTH_PATHS = ["/auth/login", "/auth/login/two-factor", "/auth/signup", "/auth/me", "/auth/logout", "/auth/forgot-password", "/auth/reset-password"];

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      credentials: "include",
      // A Blob (an uploaded file) is sent as its raw bytes.
      headers: body === undefined ? undefined : { "content-type": body instanceof Blob ? "application/octet-stream" : "application/json" },
      body: body === undefined ? undefined : body instanceof Blob ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "network", "Could not reach Pebblo. Check your connection and try again.");
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => undefined);
  if (res.ok) return data as T;

  const err = (data as { error?: { code?: string; message?: string; details?: unknown } } | undefined)?.error;
  if (res.status === 401 && !AUTH_PATHS.includes(path)) {
    const session = useSession.getState();
    if (session.hasSession) session.expire();
  }
  if (res.status === 403 && err?.code === "email_unverified" && err.message) showEmailUnverified(err.message);
  throw new ApiError(res.status, err?.code ?? "http_error", err?.message ?? "Something went wrong. Please try again.", err?.details);
}

/**
 * POSTs and reads a server-sent events reply, yielding each event. Errors before the stream
 * starts (402, 401, validation) throw ApiError like other calls.
 */
/** POSTs JSON (or a file, sent as-is) and reads server-sent events. */
export async function* apiStream(path: string, body: unknown, signal?: AbortSignal): AsyncGenerator<{ event: string; data: unknown }> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": body instanceof Blob ? body.type || "application/zip" : "application/json", accept: "text/event-stream" },
      body: body instanceof Blob ? body : JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if (signal?.aborted) return;
    throw e instanceof ApiError ? e : new ApiError(0, "network", "Could not reach Pebblo. Check your connection and try again.");
  }
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => undefined);
    const err = (data as { error?: { code?: string; message?: string } } | undefined)?.error;
    if (res.status === 401) {
      const session = useSession.getState();
      if (session.hasSession) session.expire();
    }
    if (res.status === 403 && err?.code === "email_unverified" && err.message) showEmailUnverified(err.message);
    throw new ApiError(res.status, err?.code ?? "http_error", err?.message ?? "Something went wrong. Please try again.");
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      let cut: number;
      while ((cut = buffer.indexOf("\n\n")) !== -1) {
        const block = buffer.slice(0, cut);
        buffer = buffer.slice(cut + 2);
        let event = "message";
        const data: string[] = [];
        for (const line of block.split("\n")) {
          if (line.startsWith("event:")) event = line.slice(6).trim();
          else if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
        }
        if (data.length) yield { event, data: JSON.parse(data.join("\n")) };
      }
    }
  } catch (e) {
    if (signal?.aborted) return;
    throw new ApiError(0, "network", "The connection dropped while the AI was replying. Please try again.");
  } finally {
    reader.releaseLock();
  }
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body: unknown = {}) => request<T>("POST", path, body),
  put: <T>(path: string, body: unknown) => request<T>("PUT", path, body),
  /** Uploads a file's raw bytes. */
  putFile: <T>(path: string, file: Blob) => request<T>("PUT", path, file),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  del: <T = void>(path: string, body?: unknown) => request<T>("DELETE", path, body),
};

/** Turns a 404 into null, for "get one" calls whose screens show a not-found state. */
export async function orNull<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}
