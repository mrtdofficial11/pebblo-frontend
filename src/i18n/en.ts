import { app } from "./app";

/**
 * User-facing UI strings. Long-form marketing content (blog, FAQ, legal) lives in
 * src/content so translators can work on it page by page.
 */
export const en = {
  brand: "Pebblo",
  nav: {
    product: "Product",
    build: "Build",
    buildDesc: "Describe an app and watch it appear.",
    importFix: "Import & Fix",
    importFixDesc: "Bring an app from another tool and fix it.",
    launchCheck: "Launch Check",
    launchCheckDesc: "Scan for security and readiness problems.",
    freeCheck: "Free app check",
    freeCheckDesc: "Paste your live app's address. No sign-up.",
    pricing: "Pricing",
    blog: "Blog",
    login: "Log in",
    startFree: "Start free",
    openMenu: "Open menu",
    closeMenu: "Close menu",
  },
  cta: {
    startBuilding: "Start building free",
    checkExisting: "Check my existing app",
    seePricing: "See all pricing",
    bookThis: "Book this",
    importNow: "Import now",
  },
  theme: { toggle: "Switch theme", light: "Light", dark: "Dark" },
  currency: { label: "Currency" },
  billing: { monthly: "Monthly", annual: "Annual", twoFree: "2 months free", perMonth: "/month", perYear: "/year" },
  announcement: { dismiss: "Dismiss announcement" },
  cookie: {
    title: "Cookies",
    body: "We use essential cookies to run the site. With your OK we also use analytics cookies to learn which pages help.",
    accept: "Accept all",
    essential: "Essential only",
  },
  waitlist: {
    label: "Email address",
    placeholder: "you@example.com",
    submit: "Join the waitlist",
    success: "You are on the list. We will write when your spot opens.",
    error: "Enter a valid email address.",
  },
  footer: {
    product: "Product",
    company: "Company",
    resources: "Resources",
    legal: "Legal",
    waitlistTitle: "Get early access",
    madeIn: "Made in India for makers everywhere.",
    rights: "All rights reserved.",
  },
  forms: {
    required: "This field is required.",
    sending: "Sending...",
    tryAgain: "Something went wrong. Please try again.",
  },
  demo: { label: "Sample demo", build: "Build", import: "Import", check: "Launch Check" },
  notFound: {
    title: "We could not find that page",
    body: "The link may be old, or the page may have moved. Try a search or one of these pages.",
    search: "Search the site",
    home: "Back to home",
  },
  legal: { draft: "Draft: company details are still placeholders. Fill them in (config/site.ts) and have a lawyer review before launch." },
  launchCheckNote: "Automated checks reduce common risks. They are not a replacement for a full security audit.",
  appNav: {
    home: "Home",
    projects: "Projects",
    newApp: "New app",
    import: "Import",
    checks: "Launch Checks",
    templates: "Templates",
    billing: "Billing",
    settings: "Settings",
    help: "Help",
    statusPage: "Status page",
    more: "More",
    collapse: "Collapse",
  },
  app: {
    search: "Search projects and actions",
    notifications: "Notifications",
    markAllRead: "Mark all read",
    upgrade: "Upgrade",
    creditsLow: "You are running low on builder credits.",
    creditsOut: "You are out of builder credits.",
    dismiss: "Hide for today",
    logout: "Log out",
    allCaughtUp: "You are all caught up.",
  },
  /** Signed-in app screens, one file per feature in ./app. */
  ...app,
};

/** Widen literal string types so translations can supply different text. Functions build text with values in it. */
type Widen<T> = {
  [K in keyof T]: T[K] extends string ? string : T[K] extends (...args: infer A) => string ? (...args: A) => string : T[K] extends readonly string[] ? readonly string[] : Widen<T[K]>;
};
export type Strings = Widen<typeof en>;
