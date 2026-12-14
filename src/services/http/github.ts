import { api } from "@/lib/api-client";

/** Starts GitHub sign-in: the server returns GitHub's URL, then GitHub sends the browser back to `returnTo`. */
export async function connectGithub(returnTo: string): Promise<never> {
  const { url } = await api.post<{ url: string }>("/integrations/github/connect", { returnTo });
  window.location.assign(url);
  // The page is leaving; keep callers waiting rather than showing a success state.
  return new Promise<never>(() => undefined);
}
