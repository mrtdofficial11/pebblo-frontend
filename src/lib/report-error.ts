/**
 * Reporting unexpected errors (Sentry, or GlitchTip / Bugsink). The SDK is loaded only when
 * VITE_SENTRY_DSN is set, after the page has started, so it never slows down or enlarges the app otherwise.
 */
type Context = Record<string, string | undefined>;
type Tracker = { report: (err: unknown, context?: Context) => void };

let tracker: Tracker | null = null;
const early: [unknown, Context | undefined][] = [];

export function reportError(err: unknown, context?: Context) {
  if (tracker) tracker.report(err, context);
  else if (DSN && early.length < 20) early.push([err, context]);
}

const DSN = (import.meta.env.VITE_SENTRY_DSN as string | undefined)?.trim();

export function startErrorTracking() {
  if (!DSN) return;
  void import("./error-tracking").then((m) => {
    tracker = m.start(DSN);
    for (const [err, context] of early.splice(0)) tracker.report(err, context);
  });
}
