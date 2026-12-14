import { api } from "@/lib/api-client";
import { downloadFromApi } from "@/lib/download";
import { connectGithub } from "./github";
import { accountDb, type AccountDb } from "@/mocks/account/db";
import type { ActiveSession, Appearance, Integration, LoginEvent, NotificationPrefs, Profile, TeamMember } from "@/types";
import type { SettingsService } from "../settings.service";

/**
 * Profile, password, team, sessions, notifications and appearance come from the backend.
 * GitHub (in integrations), two-factor, export and workspace deletion are real too. Other integrations and secrets are not built there yet,
 * so they keep using the mock (passed in) and are marked as mock in the UI copy.
 */
export function httpSettingsService(mock: SettingsService): SettingsService {
  return {
    ...mock,
    async getAll(): Promise<AccountDb> {
      const [profile, workspace, members, notificationPrefs, sessions, logins, appearance, real, tfa] = await Promise.all([
        api.get<Profile>("/me/profile"),
        api.get<{ name: string }>("/workspace"),
        api.get<TeamMember[]>("/workspace/members"),
        api.get<NotificationPrefs>("/me/notification-prefs"),
        api.get<ActiveSession[]>("/me/sessions"),
        api.get<LoginEvent[]>("/me/logins"),
        api.get<Appearance>("/me/appearance"),
        api.get<Integration[]>("/integrations"),
        api.get<{ enabled: boolean; recoveryCodesLeft: number }>("/me/two-factor"),
      ]);
      // GitHub is real; the other integrations are still mock.
      const integrations = accountDb.read().integrations.map((i) => real.find((r) => r.id === i.id) ?? i);
      return {
        ...accountDb.read(),
        profile,
        workspaceName: workspace.name,
        members,
        notificationPrefs,
        sessions,
        logins,
        appearance,
        integrations,
        twoFactor: tfa.enabled,
        recoveryCodesLeft: tfa.recoveryCodesLeft,
      };
    },
    saveProfile: ({ avatar: _avatar, emailVerified: _v, ...p }) => api.put<Profile>("/me/profile", p),
    changePassword: (current, next) => api.post<void>("/me/password", { current, next }),
    saveWorkspaceName: (name) => api.patch<void>("/workspace", { name }),
    async invite(email, role) {
      const members = await api.post<TeamMember[]>("/workspace/invites", { email, role });
      return members.find((m) => m.email === email.trim().toLowerCase()) ?? members[members.length - 1];
    },
    changeRole: (id, role) => api.patch<void>(`/workspace/members/${encodeURIComponent(id)}`, { role }),
    removeMember: (id) => api.del(`/workspace/members/${encodeURIComponent(id)}`),
    resendInvite: (id) => api.post<void>(`/workspace/invites/${encodeURIComponent(id)}/resend`),
    saveNotificationPrefs: (p) => api.put<NotificationPrefs>("/me/notification-prefs", p),
    signOutSession: (id) => api.del(`/me/sessions/${encodeURIComponent(id)}`),
    saveAppearance: (a) => api.put<Appearance>("/me/appearance", a),
    deleteAccount: () => api.del("/me"),
    startTwoFactor: (password) => api.post<{ secret: string; otpauthUrl: string }>("/me/two-factor/setup", { password }),
    enableTwoFactor: (code) => api.post<{ recoveryCodes: string[] }>("/me/two-factor/enable", { code }),
    disableTwoFactor: (code) => api.post<void>("/me/two-factor/disable", { code }),
    renewRecoveryCodes: (code) => api.post<{ recoveryCodes: string[] }>("/me/two-factor/recovery-codes", { code }),
    exportData: () => downloadFromApi("/me/export", "pebblo-export.zip", "The export did not work. Try again in a few minutes."),
    deleteWorkspace: (confirm) => api.del("/workspace", { confirm }).then(() => undefined),
    async setIntegration(id, connected) {
      if (id !== "github") return mock.setIntegration(id, connected);
      if (connected) return connectGithub("/app/settings/integrations");
      await api.del("/integrations/github");
      return (await api.get<Integration[]>("/integrations"))[0]!;
    },
  };
}
