import { QueryClient } from "@tanstack/react-query";

/** One app-wide client, so background work (like a running scan) can refresh lists. */
export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});
