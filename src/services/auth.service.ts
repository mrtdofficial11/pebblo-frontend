import { db } from "@/mocks/db";
import { accountDb } from "@/mocks/account/db";
import { fakeLatency, mockResponse } from "@/mocks/latency";
import type { OnboardingAnswers, SignupInput, User } from "@/types";
import { USE_MOCKS } from "@/lib/api-client";
import { httpAuthService } from "./http/auth";

export type OAuthProvider = "google" | "github";

/** Returned by login when the account has two-factor on: the code step finishes the sign-in. */
export type TwoFactorChallenge = { twoFactorChallenge: string };

export interface AuthService {
  login(email: string, password: string): Promise<User | TwoFactorChallenge>;
  /** The code from the authenticator app, or a recovery code such as "k7m2p-x9q4r". */
  loginTwoFactor(challenge: string, code: string): Promise<User>;
  signup(input: SignupInput): Promise<User>;
  loginWithProvider(provider: OAuthProvider): Promise<User>;
  logout(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  verifyEmail(code: string): Promise<void>;
  resendVerification(): Promise<void>;
  saveOnboarding(answers: OnboardingAnswers): Promise<User>;
  getCurrentUser(): Promise<User>;
}

/**
 * A returning user who logs in has an account already, so they skip onboarding.
 * Only sign-up (email, or OAuth from the sign-up page) leads to onboarding.
 */
function markReturning(user: User) {
  if (!user.onboarding) user.onboarding = { goal: "both", tools: [], country: user.currency === "INR" ? "India" : "Other" };
}

/** Mock rules: any email with a password of 8+ characters works. Code "000000" fails verification. */
const mockAuthService: AuthService = {
  async login(email, password) {
    if (password.length < 8) throw new Error("Email or password is incorrect.");
    db.write((d) => {
      d.user.email = email;
      markReturning(d.user);
    });
    if (accountDb.read().twoFactor) return mockResponse({ twoFactorChallenge: "mock" });
    return mockResponse(db.read().user);
  },
  /** Mock: any 6 digits except 000000, or anything shaped like a recovery code. */
  async loginTwoFactor(_challenge, code) {
    await fakeLatency();
    if (!(/^\d{6}$/.test(code) && code !== "000000") && !/^[a-z0-9]{5}-?[a-z0-9]{5}$/i.test(code.trim())) {
      throw new Error("That code did not match. Use the newest code from your app, or a recovery code.");
    }
    return db.read().user;
  },
  async signup({ name, email }) {
    db.write((d) => {
      d.user = { ...d.user, name, email, onboarding: undefined };
    });
    return mockResponse(db.read().user);
  },
  async loginWithProvider() {
    db.write((d) => markReturning(d.user));
    return mockResponse(db.read().user);
  },
  async logout() {
    await mockResponse(null);
  },
  async requestPasswordReset() {
    await mockResponse(null);
  },
  async verifyEmail(code) {
    await mockResponse(null);
    if (code === "000000") throw new Error("That code is not right. Check the email and try again.");
  },
  async resendVerification() {
    await mockResponse(null);
  },
  async saveOnboarding(answers) {
    db.write((d) => {
      d.user.currency = answers.currency;
      d.user.onboarding = { goal: answers.goal, tools: answers.tools, country: answers.country };
    });
    return mockResponse(db.read().user);
  },
  async getCurrentUser() {
    // Session restore ignores the dev switch so forced errors show on screens, not at sign-in.
    await fakeLatency(200, 400);
    return structuredClone(db.read().user);
  },
};

export const authService: AuthService = USE_MOCKS ? mockAuthService : httpAuthService;
