import { api, ApiError } from "@/lib/api-client";
import { useSession } from "@/hooks/use-session";
import type { User } from "@/types";
import type { AuthService } from "../auth.service";

type UserResponse = { user: User };

/** Auth against the backend. The session lives in an httpOnly cookie the browser sends for us. */
export const httpAuthService: AuthService = {
  async login(email, password) {
    const r = await api.post<UserResponse | { twoFactor: { challenge: string } }>("/auth/login", { email, password });
    return "twoFactor" in r ? { twoFactorChallenge: r.twoFactor.challenge } : r.user;
  },
  loginTwoFactor: (challenge, code) => api.post<UserResponse>("/auth/login/two-factor", { challenge, code }).then((r) => r.user),
  signup: (input) => api.post<UserResponse>("/auth/signup", input).then((r) => r.user),
  async loginWithProvider() {
    throw new ApiError(501, "not_implemented", "Google and GitHub sign-in are coming soon. Use your email for now.");
  },
  logout: () => api.post<void>("/auth/logout"),
  requestPasswordReset: (email) => api.post<void>("/auth/forgot-password", { email }),
  verifyEmail: (code) => api.post<void>("/auth/verify-email", { code }),
  resendVerification: () => api.post<void>("/auth/resend-verification"),
  saveOnboarding: (answers) => api.put<UserResponse>("/auth/onboarding", answers).then((r) => r.user),
  async getCurrentUser() {
    try {
      return (await api.get<UserResponse>("/auth/me")).user;
    } catch (e) {
      // The cookie is gone or expired: drop the local flag so the app shows the login page.
      if (e instanceof ApiError && e.status === 401) useSession.getState().signOut();
      throw e;
    }
  },
};
