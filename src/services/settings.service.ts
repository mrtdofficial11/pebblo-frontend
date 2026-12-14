import { accountDb } from "@/mocks/account/db";
import { db } from "@/mocks/db";
import { fakeLatency, mockQuery, mockResponse, newId, readForcedState } from "@/mocks/latency";
import type { Appearance, EnvVar, Integration, NotificationPrefs, Profile, Role, TeamMember } from "@/types";
import { USE_MOCKS } from "@/lib/api-client";
import { httpSettingsService } from "./http/settings";

const fail = () => {
  if (readForcedState() === "error") throw new Error("Mock error forced by the dev switch.");
};
const read = accountDb.read;
const mockRecoveryCodes = () => Array.from({ length: 10 }, (_, i) => `mock${i}-c0de${i}`);

/** Contract for profile, team, integrations, secrets, notifications, security and appearance. */
export interface SettingsService {
  getAll(): Promise<ReturnType<typeof read>>;
  /** `password` is needed (by the API) only when the email changes. */
  saveProfile(p: Profile & { password?: string }): Promise<Profile>;
  changePassword(current: string, next: string): Promise<void>;
  saveWorkspaceName(name: string): Promise<void>;
  invite(email: string, role: Role): Promise<TeamMember>;
  changeRole(id: string, role: Role): Promise<void>;
  removeMember(id: string): Promise<void>;
  resendInvite(id: string): Promise<void>;
  setIntegration(id: Integration["id"], connected: boolean): Promise<Integration>;
  saveEnvVar(v: Omit<EnvVar, "id" | "updatedAt"> & { id?: string }): Promise<EnvVar>;
  deleteEnvVar(id: string): Promise<void>;
  saveNotificationPrefs(p: NotificationPrefs): Promise<NotificationPrefs>;
  /** Step 1 (needs the password): a new secret for the QR code. */
  startTwoFactor(password: string): Promise<{ secret: string; otpauthUrl: string }>;
  /** Step 2: the first code turns it on and returns 10 recovery codes, shown once. */
  enableTwoFactor(code: string): Promise<{ recoveryCodes: string[] }>;
  /** `code`: from the app, or a recovery code. */
  disableTwoFactor(code: string): Promise<void>;
  renewRecoveryCodes(code: string): Promise<{ recoveryCodes: string[] }>;
  signOutSession(id: string): Promise<void>;
  saveAppearance(a: Appearance): Promise<Appearance>;
  /** Downloads a ZIP of the current workspace and the account. */
  exportData(): Promise<{ fileName: string }>;
  /** Owner only; `confirm` is the workspace name. Afterwards the app reloads into the next workspace. */
  deleteWorkspace(confirm: string): Promise<void>;
  deleteAccount(): Promise<void>;
}

const mockSettingsService: SettingsService = {
  getAll: () => mockQuery(read(), read()),
  async saveProfile(p) {
    await fakeLatency();
    fail();
    accountDb.write((d) => (d.profile = p));
    db.write((d) => Object.assign(d.user, { name: p.name, email: p.email, currency: p.currency }));
    return p;
  },
  async changePassword(current) {
    await fakeLatency();
    if (current.length < 8) throw new Error("Your current password is not right.");
  },
  async saveWorkspaceName(name) {
    await mockResponse(null);
    accountDb.write((d) => (d.workspaceName = name));
  },
  async invite(email, role) {
    await fakeLatency();
    fail();
    if (read().members.some((m) => m.email === email)) throw new Error("That person is already in this workspace.");
    const m: TeamMember = { id: newId("m"), name: email.split("@")[0], email, role, status: "invited", invitedAt: new Date().toISOString() };
    accountDb.write((d) => d.members.push(m));
    return m;
  },
  async changeRole(id, role) {
    await fakeLatency();
    fail();
    accountDb.write((d) => (d.members.find((m) => m.id === id)!.role = role));
  },
  async removeMember(id) {
    await mockResponse(null);
    accountDb.write((d) => (d.members = d.members.filter((m) => m.id !== id)));
  },
  async resendInvite(id) {
    await mockResponse(null);
    accountDb.write((d) => (d.members.find((m) => m.id === id)!.invitedAt = new Date().toISOString()));
  },
  async setIntegration(id, connected) {
    await fakeLatency(600, 1100);
    fail();
    accountDb.write((d) => {
      const i = d.integrations.find((x) => x.id === id)!;
      i.connected = connected;
      i.account = connected ? (i.account ?? ({ github: "aarav-mehta", gitlab: "aarav.mehta", slack: "Glow Studio · #launches" } as Record<string, string>)[id] ?? `${id}-test-account`) : undefined;
      i.lastUsed = connected ? new Date().toISOString() : i.lastUsed;
    });
    return structuredClone(read().integrations.find((x) => x.id === id)!);
  },
  async saveEnvVar(v) {
    await fakeLatency();
    fail();
    const now = new Date().toISOString();
    if (read().envVars.some((e) => e.key === v.key && e.projectId === v.projectId && e.id !== v.id)) throw new Error(`${v.key} already exists in this project.`);
    let saved!: EnvVar;
    accountDb.write((d) => {
      if (v.id) {
        const e = d.envVars.find((x) => x.id === v.id)!;
        Object.assign(e, v, { updatedAt: now });
        saved = e;
      } else {
        saved = { ...v, id: newId("e"), updatedAt: now };
        d.envVars.push(saved);
      }
    });
    return structuredClone(saved);
  },
  async deleteEnvVar(id) {
    await mockResponse(null);
    accountDb.write((d) => (d.envVars = d.envVars.filter((e) => e.id !== id)));
  },
  async saveNotificationPrefs(p) {
    await fakeLatency(300, 600);
    fail();
    accountDb.write((d) => (d.notificationPrefs = p));
    return p;
  },
  async startTwoFactor(password) {
    await fakeLatency();
    if (password.length < 8) throw new Error("That password is not right.");
    const secret = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
    return { secret, otpauthUrl: `otpauth://totp/Pebblo:${encodeURIComponent(read().profile.email)}?secret=${secret}&issuer=Pebblo` };
  },
  // Mock: any 6 digits work except 000000.
  async enableTwoFactor(code) {
    await fakeLatency();
    if (!/^\d{6}$/.test(code) || code === "000000") throw new Error("That code did not match. Check your authenticator app.");
    accountDb.write((d) => ((d.twoFactor = true), (d.recoveryCodesLeft = 10)));
    return { recoveryCodes: mockRecoveryCodes() };
  },
  async disableTwoFactor(code) {
    await fakeLatency();
    if (code === "000000") throw new Error("That code did not match.");
    accountDb.write((d) => ((d.twoFactor = false), (d.recoveryCodesLeft = 0)));
  },
  async renewRecoveryCodes(code) {
    await fakeLatency();
    if (code === "000000") throw new Error("That code did not match.");
    accountDb.write((d) => (d.recoveryCodesLeft = 10));
    return { recoveryCodes: mockRecoveryCodes() };
  },
  async signOutSession(id) {
    await mockResponse(null);
    accountDb.write((d) => (d.sessions = d.sessions.filter((s) => s.id !== id)));
  },
  async saveAppearance(a) {
    accountDb.write((d) => (d.appearance = a));
    return mockResponse(a);
  },
  exportData: () => mockResponse({ fileName: `pebblo-export-${new Date().toISOString().slice(0, 10)}.zip` }),
  async deleteWorkspace() {
    await fakeLatency();
  },
  async deleteAccount() {
    await fakeLatency();
    localStorage.removeItem("sr-mock-db-v1");
    localStorage.removeItem("sr-mock-launch-v2");
    localStorage.removeItem("sr-mock-account-v1");
  },
};

export const settingsService: SettingsService = USE_MOCKS ? mockSettingsService : httpSettingsService(mockSettingsService);
