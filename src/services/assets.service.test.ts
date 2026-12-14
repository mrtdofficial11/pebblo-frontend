import { describe, expect, it } from "vitest";
import { uploadPathFor, withUploads, type ProjectAsset } from "./assets.service";

const asset = (sitePath: string): ProjectAsset => ({ path: `public${sitePath}`, sitePath, bytes: 10, contentType: "image/png", createdAt: "", url: `https://api.test/raw${sitePath}` });

describe("withUploads", () => {
  it("points uploaded files' addresses at where the preview can load them", () => {
    const html = `<img src="/images/logo.png"><img src='images/logo.png'><div style="background:url(/images/logo.png)"></div><a href="/images/logo.png?v=2">x</a>`;
    const out = withUploads(html, [asset("/images/logo.png")]);
    expect(out).toBe(
      `<img src="https://api.test/raw/images/logo.png"><img src='https://api.test/raw/images/logo.png'><div style="background:url(https://api.test/raw/images/logo.png)"></div><a href="https://api.test/raw/images/logo.png?v=2">x</a>`,
    );
  });

  it("leaves look-alike paths and text alone", () => {
    const html = `<img src="/images/logo.png.bak"><img src="/other/images/logo.png"><p>images/logo.png is our logo</p>`;
    expect(withUploads(html, [asset("/images/logo.png")])).toBe(html.replace("<p>images", "<p>images"));
  });
});

describe("uploadPathFor", () => {
  it("files uploads by kind with safe names", () => {
    expect(uploadPathFor(new File(["x"], "My Logo (1).PNG"))).toBe("public/images/my-logo-1.png");
    expect(uploadPathFor(new File(["x"], "Inter.woff2"))).toBe("public/fonts/inter.woff2");
    expect(uploadPathFor(new File(["x"], "menu.pdf"))).toBe("public/files/menu.pdf");
  });
});
