import * as Sentry from "@sentry/react";
import type { ErrorEvent } from "@sentry/react";
import { useSession } from "@/hooks/use-session";

const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
const SECRET_PARAM = /([?&#](?:token|code|key|secret|password|signature|state|access_token)=)[^&#\s]*/gi;
const clean = (s: string | undefined) => s?.replace(EMAIL, "[email]").replace(SECRET_PARAM, "$1[removed]");

/** No personal data leaves the browser: emails and tokens are removed, the user is only an ID. */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  if (event.request) {
    event.request.url = clean(event.request.url);
    delete event.request.cookies;
    if (event.request.headers) delete event.request.headers.Referer;
  }
  if (event.user) event.user = event.user.id ? { id: event.user.id } : undefined;
  event.message = clean(event.message);
  for (const ex of event.exception?.values ?? []) ex.value = clean(ex.value);
  for (const b of event.breadcrumbs ?? []) {
    b.message = clean(b.message);
    for (const k of ["url", "from", "to"]) if (b.data?.[k]) b.data[k] = clean(String(b.data[k]));
  }
  return event;
}

export function start(dsn: string) {
  Sentry.init({
    dsn,
    environment: (import.meta.env.VITE_SENTRY_ENVIRONMENT as string | undefined) ?? import.meta.env.MODE,
    release: import.meta.env.VITE_RELEASE as string | undefined,
    sendDefaultPii: false,
    // Errors only: no tracing, no session replays.
    tracesSampleRate: 0,
    maxBreadcrumbs: 30,
    // Browser extensions throw into every page they touch; those are not our errors.
    denyUrls: [/^chrome-extension:\/\//, /^moz-extension:\/\//, /^safari-(web-)?extension:\/\//],
    ignoreErrors: ["ResizeObserver loop limit exceeded", "ResizeObserver loop completed with undelivered notifications"],
    beforeSend: (event) => scrubEvent(event),
  });
  const setUser = (id: string | undefined) => Sentry.setUser(id ? { id } : null);
  setUser(useSession.getState().user?.id);
  useSession.subscribe((s) => setUser(s.user?.id));
  return {
    report(err: unknown, context?: Record<string, string | undefined>) {
      Sentry.withScope((scope) => {
        for (const [k, v] of Object.entries(context ?? {})) if (v) scope.setTag(k, v);
        Sentry.captureException(err);
      });
    },
  };
}
