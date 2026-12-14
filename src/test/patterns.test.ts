import { describe, expect, it } from "vitest";
import { GITLAB_RE, REPO_RE, repoPattern } from "@/features/import/ConnectStep";
import { FIGMA_RE, figmaFileName } from "@/features/new-app/ScreenshotStart";

describe("repository addresses", () => {
  it("accepts GitHub repos only for GitHub", () => {
    expect(REPO_RE.test("https://github.com/asha/kirana-store")).toBe(true);
    expect(REPO_RE.test("github.com/asha/kirana-store/")).toBe(true);
    expect(REPO_RE.test("https://github.com/asha")).toBe(false);
    expect(REPO_RE.test("https://gitlab.com/asha/kirana")).toBe(false);
  });

  it("accepts GitLab projects, including subgroups", () => {
    expect(GITLAB_RE.test("https://gitlab.com/asha/kirana")).toBe(true);
    expect(GITLAB_RE.test("gitlab.com/team/shop/web")).toBe(true);
    expect(GITLAB_RE.test("https://gitlab.com/asha")).toBe(false);
  });

  it("picks the pattern from the source", () => {
    expect(repoPattern("gitlab")).toBe(GITLAB_RE);
    expect(repoPattern("github")).toBe(REPO_RE);
  });
});

describe("Figma links", () => {
  it("accepts design, file and prototype links", () => {
    for (const kind of ["design", "file", "proto"]) expect(FIGMA_RE.test(`https://www.figma.com/${kind}/AbC123/Home`)).toBe(true);
    expect(FIGMA_RE.test("https://figma.com/community/file/123")).toBe(false);
    expect(FIGMA_RE.test("https://example.com/design/AbC123")).toBe(false);
  });

  it("names the design after the link", () => {
    expect(figmaFileName("https://www.figma.com/design/AbC123/Bakery-Home?node-id=1-2")).toBe("Bakery-Home.fig");
    expect(figmaFileName("figma.com/file/AbC123/Caf%C3%A9-Menu")).toBe("Café-Menu.fig");
    expect(figmaFileName("https://figma.com/design/AbC123")).toBe("Figma design.fig");
  });
});
