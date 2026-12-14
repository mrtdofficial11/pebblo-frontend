type Props = Record<string, string | number | boolean | undefined>;

/**
 * Analytics stub. No vendor is wired up; events go to the console in development
 * so you can see what will be tracked. Swap the body for your provider later.
 */
export function trackEvent(name: string, props: Props = {}) {
  if (import.meta.env.DEV) {
    console.debug("[track]", name, props);
  }
}
