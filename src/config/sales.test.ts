import { afterEach, describe, expect, it, vi } from "vitest";

const load = async (env: Record<string, string>) => {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  return import("./sales");
};

describe("sales settings", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("defaults to GST at 18% and both currencies", async () => {
    const s = await load({ VITE_GST_PERCENT: "", VITE_CURRENCIES: "" });
    expect(s.GST_PERCENT).toBe(18);
    expect(s.gstRegistered).toBe(true);
    expect(s.currencies).toEqual(["INR", "USD"]);
  });

  it("sells in INR only without GST, as an individual who is not GST-registered", async () => {
    const s = await load({ VITE_GST_PERCENT: "0", VITE_CURRENCIES: "INR" });
    expect(s.gstRegistered).toBe(false);
    expect(s.sellsUsd).toBe(false);
    expect(s.offeredCurrency("USD")).toBe("INR");
    const { gstFor } = await import("@/services/checkout.service");
    expect(gstFor(2399, "INR")).toBe(0);
  });

  it("ignores unknown currencies", async () => {
    const s = await load({ VITE_CURRENCIES: "usd, EUR" });
    expect(s.currencies).toEqual(["USD"]);
    expect(s.offeredCurrency("INR")).toBe("USD");
  });
});
