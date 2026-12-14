/** Demo (mock) mode shows every screen; with the real backend, features it does not have yet are hidden. */
const DEMO = import.meta.env.VITE_USE_MOCKS !== "false";

export const flags = {
  hindi: false,
  nativeMobile: false,
  coupons: false,
  emergentImport: false,
  /**
   * Analytics (and the cookie banner that asks for it). Off: trackEvent only logs in development, and the
   * site sets essential cookies only, which need no banner. When you add an analytics tool, wire it into
   * lib/analytics.ts so it runs only after "Accept all", turn this on, and update the privacy policy.
   */
  analytics: false,
  // Not built on the backend yet. Turn each on once its API exists.
  /** "Continue with Google / GitHub" on the log-in and sign-up pages. */
  socialSignIn: DEMO,
  /** The builder's GitHub button and dialog (linking a repo to a built project). GitHub in Settings is real. */
  builderGithub: DEMO,
  /** Supabase: the builder's Database tab and the Settings integration. */
  supabase: DEMO,
  /** The builder's Share menu (public preview link, invite to this project). */
  shareLinks: DEMO,
  /**
   * Settings → Secrets (environment variables per project). Off everywhere, demo included: published apps
   * are static files, so a "secret" would end up readable in the page. Turn on with server-side app code.
   */
  projectSecrets: false,
  /** Supabase, Slack, GitLab, Razorpay and Stripe in Settings → Integrations. Off everywhere until built. */
  moreIntegrations: false,
  /** The WhatsApp column in notification settings. */
  whatsapp: DEMO,
  /** Teammates' avatars and "editing" markers in the builder (needs a real-time server). */
  presence: DEMO,
} as const;

export type FlagName = keyof typeof flags;

export const isEnabled = (flag: FlagName): boolean => flags[flag];
