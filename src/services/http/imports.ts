import { api, apiStream, ApiError } from "@/lib/api-client";
import type { ImportResult, Project, RepoOption } from "@/types";
import type { ImportService } from "../import.service";

type Done = { project: Project; result: ImportResult };

/** Imports run on the server: it downloads or unpacks the code, reports what it found, and keeps a copy for Launch Check. */
export const httpImportService: ImportService = {
  listRepos: () => api.get<RepoOption[]>("/github/repos"),

  async analyze(input, onStep, signal) {
    const stream =
      input.source === "zip" || input.file
        ? (() => {
            if (!input.file) throw new ApiError(400, "bad_request", "Choose the zip file again.");
            const q = new URLSearchParams({ source: input.source, fileName: input.file.name });
            return apiStream(`/imports/zip?${q}`, input.file, signal);
          })()
        : apiStream("/imports", { source: input.source, repoUrl: input.repoUrl?.trim() }, signal);
    for await (const { event, data } of stream) {
      if (event === "step") {
        const s = data as { index: number; detail: string };
        onStep(s.index, s.detail);
      } else if (event === "done") {
        onStep(6);
        return data as Done;
      } else if (event === "error") {
        const e = data as { code: string; message: string };
        throw new ApiError(400, e.code, e.message);
      }
    }
    if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
    throw new ApiError(0, "network", "The connection dropped before the import finished. Try again.");
  },

  joinWaitlist: (source, email) => api.post<void>("/imports/waitlist", { source, email }),
};
