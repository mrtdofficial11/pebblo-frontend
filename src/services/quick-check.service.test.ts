import { describe, expect, it, vi } from "vitest";
import { normalizeSiteUrl, quickCheckService, quickCheckSteps } from "./quick-check.service";

describe("normalizeSiteUrl", () => {
  it.each([
    ["myshop.in", "https://myshop.in"],
    ["  https://MyShop.in/cart?x=1  ", "https://myshop.in"],
    ["http://bakery.lovable.app/", "https://bakery.lovable.app"],
  ])("turns %j into %j", (input, out) => {
    expect(normalizeSiteUrl(input)).toBe(out);
  });

  it.each(["", "   ", "not a url", "localhost:3000", "http://192.168.1.4", "github.com/me/repo", "https://github.com/me/repo"])("rejects %j", (input) => {
    expect(normalizeSiteUrl(input)).toBeNull();
  });
});

describe("quickCheckService.run", () => {
  it("reports every step and gives the same result for the same site", async () => {
    const onStep = vi.fn();
    const a = await quickCheckService.run("https://myshop.in", onStep);
    const b = await quickCheckService.run("https://myshop.in", () => {});
    expect(onStep.mock.calls.map(([n]) => n)).toEqual(quickCheckSteps.map((_, i) => i + 1));
    expect(b).toEqual(a);
    expect(a.score).toBeGreaterThanOrEqual(28);
    expect(a.score).toBeLessThanOrEqual(100);
    expect(a.skipped).toContain("Rate limits and input checks");
  });

  it("caps the score below 70 when a critical problem is found", async () => {
    for (const site of ["a.in", "b.in", "c.in", "d.in", "e.in", "f.in", "g.in", "h.in"]) {
      const r = await quickCheckService.run(`https://${site}`, () => {});
      if (r.findings.some((f) => f.severity === "critical")) expect(r.score).toBeLessThan(70);
    }
  });

  it("fails for a site that cannot be loaded", async () => {
    await expect(quickCheckService.run("https://broken.example.com", () => {})).rejects.toThrow(/could not load/i);
  });
});
