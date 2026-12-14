import { afterEach, describe, expect, it, vi } from "vitest";
import { api, ApiError, orNull } from "./api-client";
import { useSession } from "@/hooks/use-session";

const reply = (status: number, body?: unknown) =>
  vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));

afterEach(() => useSession.setState({ hasSession: false, expired: false, user: null }));

describe("api client", () => {
  it("sends JSON with the session cookie and returns the body", async () => {
    const f = reply(200, { id: "prj_1" });
    await expect(api.post("/projects", { name: "A" })).resolves.toEqual({ id: "prj_1" });
    const [url, init] = f.mock.calls[0]!;
    expect(url).toBe("http://localhost:4000/api/v1/projects");
    expect(init).toMatchObject({ method: "POST", credentials: "include", body: JSON.stringify({ name: "A" }) });
  });

  it("returns undefined for 204", async () => {
    reply(204);
    await expect(api.del("/projects/x")).resolves.toBeUndefined();
  });

  it("turns server errors into ApiError with the server's message", async () => {
    reply(402, { error: { code: "limit_reached", message: "Upgrade first." } });
    await expect(api.post("/projects")).rejects.toMatchObject({ status: 402, code: "limit_reached", message: "Upgrade first." });
  });

  it("marks the session expired on a 401 outside the auth routes", async () => {
    useSession.setState({ hasSession: true });
    reply(401, { error: { code: "unauthorized", message: "Please log in to continue." } });
    await expect(api.get("/projects")).rejects.toBeInstanceOf(ApiError);
    expect(useSession.getState().expired).toBe(true);
  });

  it("does not expire the session for a wrong password", async () => {
    useSession.setState({ hasSession: true });
    reply(401, { error: { code: "unauthorized", message: "Email or password is incorrect." } });
    await expect(api.post("/auth/login", {})).rejects.toThrow("Email or password is incorrect.");
    expect(useSession.getState().expired).toBe(false);
  });

  it("explains network failures and maps 404 to null where asked", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(api.get("/projects")).rejects.toMatchObject({ code: "network" });
    reply(404, { error: { code: "not_found", message: "Project was not found." } });
    await expect(orNull(api.get("/projects/missing"))).resolves.toBeNull();
  });
});

describe("apiStream", () => {
  it("parses server-sent events split across chunks", async () => {
    const { apiStream } = await import("./api-client");
    const parts = ['event: text\ndata: {"chunk":"Hel', 'lo"}\n\nevent: done\ndata: {"ok":true}\n\n'];
    const body = new ReadableStream({ start: (c) => { for (const p of parts) c.enqueue(new TextEncoder().encode(p)); c.close(); } });
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(body, { status: 200, headers: { "content-type": "text/event-stream" } }));
    const out = [];
    for await (const e of apiStream("/projects/p/messages", {})) out.push(e);
    expect(out).toEqual([{ event: "text", data: { chunk: "Hello" } }, { event: "done", data: { ok: true } }]);
  });

  it("throws the server's error before the stream starts", async () => {
    const { apiStream } = await import("./api-client");
    reply(402, { error: { code: "limit_reached", message: "Not enough builder credits left this month." } });
    await expect(apiStream("/projects/p/messages", {}).next()).rejects.toMatchObject({ status: 402, code: "limit_reached" });
  });
});
