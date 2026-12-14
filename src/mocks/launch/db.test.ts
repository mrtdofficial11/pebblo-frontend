import { describe, expect, it } from "vitest";
import type { Finding } from "@/types";
import { categoryScores } from "./db";

const finding = (category: Finding["category"], severity: Finding["severity"], status: Finding["status"] = "open"): Finding => ({
  id: `${category}-${severity}`,
  scanId: "s1",
  category,
  severity,
  status,
  title: "t",
  explanation: "e",
  why: "w",
  howToFix: "h",
});

describe("categoryScores", () => {
  it("scores all 11 areas, including rate limits and input (abuse)", () => {
    const s = categoryScores([]);
    expect(Object.keys(s)).toHaveLength(11);
    expect(s.abuse).toBe(100);
  });

  it("takes points off for open problems only, with a floor of 15", () => {
    const s = categoryScores([
      finding("abuse", "high"),
      finding("abuse", "medium"),
      finding("secrets", "critical"),
      finding("secrets", "critical"),
      finding("secrets", "critical"),
      finding("login", "critical", "fixed"),
    ]);
    expect(s.abuse).toBe(60);
    expect(s.secrets).toBe(15);
    expect(s.login).toBe(100);
  });
});
