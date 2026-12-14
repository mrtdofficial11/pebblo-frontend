import { describe, expect, it } from "vitest";
import type { ErrorEvent } from "@sentry/react";
import { scrubEvent } from "./error-tracking";

describe("scrubEvent", () => {
  it("removes emails, tokens and everything about the user but the ID", () => {
    const e = scrubEvent({
      type: undefined,
      message: "Could not invite ravi@shop.in",
      request: { url: "https://app.test/app/reset-password?token=abc123", headers: { Referer: "https://app.test/x?code=1" } },
      user: { id: "usr_1", email: "asha@example.com", ip_address: "{{auto}}" },
      exception: { values: [{ type: "Error", value: "Failed for asha@example.com" }] },
      breadcrumbs: [{ category: "navigation", data: { from: "/a?token=zzz", to: "/b" } }],
    } as ErrorEvent);
    const text = JSON.stringify(e);
    for (const s of ["ravi@", "asha@", "abc123", "zzz", "code=1", "{{auto}}"]) expect(text).not.toContain(s);
    expect(e.user).toEqual({ id: "usr_1" });
  });
});
