import { api, apiStream, ApiError } from "@/lib/api-client";
import type { FixService, GeneratedFix } from "../fix.service";

/** AI fixes run on the server: it writes the fix, re-runs the Launch Check rules on it, then applies it as a builder version. */
export const httpFixService: FixService = {
  async generateFix(findingId, onStep, signal) {
    for await (const { event, data } of apiStream(`/findings/${encodeURIComponent(findingId)}/fix`, {}, signal)) {
      if (event === "step") onStep((data as { index: number }).index);
      else if (event === "done") return (data as { fix: GeneratedFix }).fix;
      else if (event === "error") {
        const e = data as { code: string; message: string };
        throw new ApiError(502, e.code, e.message);
      }
    }
    throw new ApiError(0, "network", "The connection dropped before the fix was ready. Your AI fix was not used.");
  },
  openPullRequest: (fix) => api.post<{ number: number; url: string; status: "open" | "merged" | "closed" }>(`/fixes/${encodeURIComponent(fix.id)}/pull-request`),
  applyFix: (fix) => api.post<{ versionId: string }>(`/fixes/${encodeURIComponent(fix.id)}/apply`),
};
