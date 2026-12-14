import { describe, expect, it } from "vitest";
import { nextRescanAt, rescanService } from "./rescan.service";

// 2026-12-08 is a Tuesday.
const tue = (h: number, m = 0) => new Date(2026, 11, 8, h, m);

describe("nextRescanAt", () => {
  it("runs later today when 9:00 has not passed", () => {
    expect(nextRescanAt(2, tue(8, 30))).toEqual(new Date(2026, 11, 8, 9, 0));
  });

  it("waits a full week when today's 9:00 has passed", () => {
    expect(nextRescanAt(2, tue(9, 0))).toEqual(new Date(2026, 11, 15, 9, 0));
    expect(nextRescanAt(2, tue(18))).toEqual(new Date(2026, 11, 15, 9, 0));
  });

  it("picks the next matching weekday", () => {
    expect(nextRescanAt(1, tue(10))).toEqual(new Date(2026, 11, 14, 9, 0)); // Monday
    expect(nextRescanAt(5, tue(10))).toEqual(new Date(2026, 11, 11, 9, 0)); // Friday
    expect(nextRescanAt(0, tue(10))).toEqual(new Date(2026, 11, 13, 9, 0)); // Sunday
  });
});

describe("rescanService", () => {
  it("returns an off schedule for a project without one", async () => {
    expect(await rescanService.get("p_unknown")).toEqual({ projectId: "p_unknown", enabled: false, weekday: 1, alertOnDrop: true });
  });

  it("saves, reads back and replaces a schedule", async () => {
    await rescanService.save({ projectId: "p_test", enabled: true, weekday: 4, alertOnDrop: false });
    await rescanService.save({ projectId: "p_test", enabled: true, weekday: 5, alertOnDrop: true });
    expect(await rescanService.get("p_test")).toEqual({ projectId: "p_test", enabled: true, weekday: 5, alertOnDrop: true });
    expect((await rescanService.list()).filter((s) => s.projectId === "p_test")).toHaveLength(1);
  });
});
