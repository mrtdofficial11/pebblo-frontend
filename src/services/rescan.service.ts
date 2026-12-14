import { launchDb } from "@/mocks/launch/db";
import { mockQuery, mockResponse } from "@/mocks/latency";
import type { RescanSchedule } from "@/types";
import { USE_MOCKS } from "@/lib/api-client";
import { httpRescanService } from "./http/scans";

/** Contract for /projects/:id/rescan-schedule. Pro and Agency only; the server enforces the plan. */
export interface RescanService {
  list(): Promise<RescanSchedule[]>;
  get(projectId: string): Promise<RescanSchedule>;
  save(schedule: RescanSchedule): Promise<RescanSchedule>;
}

const off = (projectId: string): RescanSchedule => ({ projectId, enabled: false, weekday: 1, alertOnDrop: true });

/** Next run at 9:00 on the chosen weekday (today counts if 9:00 has not passed). */
export function nextRescanAt(weekday: number, from = new Date()): Date {
  const d = new Date(from);
  d.setHours(9, 0, 0, 0);
  let add = (weekday - d.getDay() + 7) % 7;
  if (add === 0 && d <= from) add = 7;
  d.setDate(d.getDate() + add);
  return d;
}

const mockRescanService: RescanService = {
  async list() {
    return mockQuery(structuredClone(launchDb.read().schedules), []);
  },
  async get(projectId) {
    return mockQuery(structuredClone(launchDb.read().schedules.find((s) => s.projectId === projectId) ?? off(projectId)), off(projectId));
  },
  async save(schedule) {
    await mockResponse(null);
    launchDb.write((d) => {
      d.schedules = d.schedules.filter((s) => s.projectId !== schedule.projectId).concat(schedule);
    });
    return structuredClone(schedule);
  },
};

export const rescanService: RescanService = USE_MOCKS ? mockRescanService : httpRescanService;
