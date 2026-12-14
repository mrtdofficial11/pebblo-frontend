import { beforeEach, describe, expect, it } from "vitest";
import { accountDb } from "@/mocks/account/db";
import { billingService } from "@/services";
import { creditsLeftNow, estimateCredits } from "./credits";

const setAccount = (used: number, total: number, monthlyCap: number | null, alertAt: number | null = 80) =>
  accountDb.write((d) => {
    d.usage.credits = used;
    d.usage.creditsTotal = total;
    d.spendControls = { monthlyCap, alertAt, confirmFrom: 3 };
  });

describe("estimateCredits", () => {
  it("charges 1 for planning, whatever the length", () => {
    expect(estimateCredits("a ".repeat(100), "plan")).toBe(1);
  });

  it("charges 2 for a short build and 3 for a long one", () => {
    expect(estimateCredits("Add a contact form", "build")).toBe(2);
    expect(estimateCredits("word ".repeat(31), "build")).toBe(3);
    expect(estimateCredits("word ".repeat(30), "build")).toBe(2);
  });
});

describe("spending credits", () => {
  beforeEach(() => setAccount(0, 100, null));

  it("reports the alert once, when the charge crosses the alert level", async () => {
    setAccount(78, 100, null);
    expect(await billingService.spendCredits(1)).toEqual({ alertCrossed: null });
    expect(await billingService.spendCredits(2)).toEqual({ alertCrossed: 81 });
    expect(await billingService.spendCredits(2)).toEqual({ alertCrossed: null });
  });

  it("never reports when the alert is off", async () => {
    setAccount(78, 100, null, null);
    expect(await billingService.spendCredits(10)).toEqual({ alertCrossed: null });
  });

  it("uses the monthly cap as the limit and never charges past it", async () => {
    setAccount(30, 100, 40);
    const { alertCrossed } = await billingService.spendCredits(10);
    expect(accountDb.read().usage.credits).toBe(40);
    expect(alertCrossed).toBe(100);
  });

  it("counts the cap when working out credits left", async () => {
    setAccount(30, 100, 40);
    expect(await creditsLeftNow()).toBe(10);
    setAccount(30, 100, null);
    expect(await creditsLeftNow()).toBe(70);
    setAccount(30, 100, 500);
    expect(await creditsLeftNow()).toBe(70);
  });
});
