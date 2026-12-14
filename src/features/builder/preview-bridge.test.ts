import { describe, expect, it } from "vitest";
import { BRIDGE_ID, PREVIEW_SANDBOX, readMessage, withBridge } from "./preview-bridge";

describe("preview bridge", () => {
  it("never gives the preview Pebblo's origin", () => {
    expect(PREVIEW_SANDBOX).toContain("allow-scripts");
    expect(PREVIEW_SANDBOX).not.toContain("allow-same-origin");
    expect(PREVIEW_SANDBOX).not.toContain("allow-top-navigation");
  });

  it("puts the bridge before the page's own scripts", () => {
    const page = withBridge('<!doctype html><html lang="en"><head><script>window.app=1</script></head><body></body></html>');
    expect(page.indexOf(BRIDGE_ID)).toBeGreaterThan(-1);
    expect(page.indexOf(BRIDGE_ID)).toBeLessThan(page.indexOf("window.app"));
    expect(withBridge("<html><body>Hi</body></html>")).toMatch(/^<html><head><script id="__sr-bridge">/);
    expect(withBridge("<h1>Hi</h1>")).toMatch(/^<script id="__sr-bridge">[\s\S]*<\/script><h1>Hi<\/h1>$/);
    // The bridge's own code never closes its script tag early.
    expect(withBridge("<h1>x</h1>").match(/<\/script>/g)).toHaveLength(1);
  });

  it("accepts only well-formed messages", () => {
    expect(readMessage({ sr: 1, type: "ready" })).toEqual({ sr: 1, type: "ready" });
    expect(readMessage({ type: "ready" })).toBeNull();
    expect(readMessage("ready")).toBeNull();
    expect(readMessage({ sr: 1, type: "ask", text: "spend my credits" })).toBeNull();
    expect(readMessage({ sr: 1, type: "log", level: "info", message: "x" })).toBeNull();
    expect(readMessage({ sr: 1, type: "select", tag: "h1", label: "Hi", text: "Hi", top: 1, left: 2, width: 3 })).toMatchObject({ type: "select", tag: "h1" });
    expect(readMessage({ sr: 1, type: "select", tag: "h1", label: "Hi", text: "Hi", top: "1", left: 2, width: 3 })).toBeNull();
    expect(readMessage({ sr: 1, type: "html", nonce: "a".repeat(65), html: "" })).toBeNull();
  });
});
