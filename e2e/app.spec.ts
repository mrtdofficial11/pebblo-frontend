import { expect, test } from "@playwright/test";
import { logIn, signIn } from "./helpers";

test("the app needs a login and returns you to the page you asked for", async ({ page }) => {
  await page.goto("/app/billing");
  await expect(page).toHaveURL(/\/app\/login/);
  await logIn(page);
  await expect(page).toHaveURL(/\/app\/billing$/);
});

test("sidebar collapses and expands from its header", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  const expand = page.getByRole("button", { name: "Expand sidebar" });
  await expect(expand).toBeVisible();
  await expand.click();
  await expect(page.getByRole("button", { name: "Collapse sidebar" })).toBeVisible();
});

test("new app can start from a Figma link", async ({ page }) => {
  await signIn(page, "/app/new");
  await page.getByRole("button", { name: "Figma link" }).click();
  const link = page.getByLabel("Paste a Figma share link");
  const use = page.getByRole("button", { name: "Use design" });
  await link.fill("https://example.com/not-figma");
  await expect(use).toBeDisabled();
  await link.fill("https://www.figma.com/design/AbC123/Bakery-Home?node-id=1-2");
  await use.click();
  await expect(page.getByText("Building from your Figma design")).toBeVisible();
  await expect(page.getByText(/figma\.com\/design\/AbC123\/Bakery-Home/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove Figma design" })).toBeVisible();
});

test("billing: spending controls save and survive a reload", async ({ page }) => {
  await signIn(page, "/app/billing#spending");
  const cap = page.getByRole("switch", { name: /set a monthly credit cap/i });
  await expect(cap).not.toBeChecked();
  await cap.check({ force: true });
  await page.getByLabel("Cap per month").fill("150");
  await page.getByRole("button", { name: "Save controls" }).click();
  await expect(page.getByText("Spending controls saved")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("switch", { name: /set a monthly credit cap/i })).toBeChecked();
  await expect(page.getByLabel("Cap per month")).toHaveValue("150");
});

test("settings: notifications include weekly re-scan alerts", async ({ page }) => {
  await signIn(page, "/app/settings?tab=notifications");
  await expect(page.getByText("Score dropped on a weekly re-scan")).toBeVisible();
});

test("builder: a message sent while the AI works is queued and then runs", async ({ page }) => {
  await signIn(page, "/app/projects/p_kirana");
  const box = page.getByPlaceholder(/ask for a change|describe what you want/i);
  await box.fill("Add a contact form");
  await box.press("Enter");

  const followUp = page.getByPlaceholder(/add a follow-up/i);
  await expect(followUp).toBeVisible();
  await followUp.fill("Make the header blue");
  await followUp.press("Enter");
  await expect(page.getByText("Up next (1)")).toBeVisible();
  await expect(page.getByText(/got your follow-up: "make the header blue"/i)).toBeVisible();

  // When the first reply finishes, the queued one is sent on its own.
  await expect(page.getByText("Up next (1)")).toBeHidden({ timeout: 30_000 });
  await expect(page.getByText("Make the header blue", { exact: true })).toBeVisible();
});

test("GitLab import: fixes open as merge requests", async ({ page }) => {
  test.setTimeout(90_000);
  await signIn(page, "/app/import");
  await page.getByRole("radio", { name: /gitlab repository/i }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Repository link").fill("https://gitlab.com/asha/kirana-store");
  await page.getByRole("button", { name: "Analyze my app" }).click();
  await page.getByRole("button", { name: /run launch check/i }).click({ timeout: 30_000 });

  await expect(page).toHaveURL(/\/check\//);
  // Open the first finding card, then ask for a fix.
  await page.getByRole("button", { expanded: false }).filter({ hasText: "Critical" }).first().click({ timeout: 45_000 });
  await page.getByRole("button", { name: "Fix with AI", exact: true }).first().click();
  const open = page.getByRole("button", { name: "Open merge request" });
  await open.click({ timeout: 20_000 });
  await expect(page.getByText(/Merge request !\d+ is open/)).toBeVisible({ timeout: 15_000 });
  const view = page.getByRole("link", { name: /view on gitlab/i });
  await expect(view).toHaveAttribute("href", /gitlab\.com\/.+\/-\/merge_requests\/\d+/);
  await expect(page.getByText(/pull request/i)).toHaveCount(0);
});

test("builder: the preview is sandboxed away from Pebblo, and visual edit still works", async ({ page }) => {
  await signIn(page, "/app/projects/p_kirana");
  const frame = page.locator('iframe[title]').first();
  await expect(frame).toHaveAttribute("sandbox", /allow-scripts/);
  expect(await frame.getAttribute("sandbox")).not.toContain("allow-same-origin");

  const preview = page.frameLocator('iframe[title]').first();
  await expect(preview.locator("body")).toBeVisible();
  // The project's code cannot reach the builder's page or its storage, but its own storage still works.
  const probe = await preview.locator("body").evaluate(() => {
    let parentDoc = "blocked";
    try {
      parentDoc = window.parent.document.title;
    } catch {
      /* expected */
    }
    localStorage.setItem("cart", "2");
    return { parentDoc, origin: window.origin, cart: localStorage.getItem("cart") };
  });
  expect(probe).toEqual({ parentDoc: "blocked", origin: "null", cart: "2" });

  // Visual edit: pick a heading, change its text, and the change is saved as a version.
  await page.getByText("Visual edit", { exact: true }).click();
  await expect(page.getByRole("switch", { name: /visual edit/i })).toBeChecked();
  const heading = preview.locator("h1, h2").first();
  await heading.click();
  await page.getByRole("toolbar").getByRole("button", { name: /edit text/i }).click();
  await page.getByLabel(/element text/i).fill("Fresh groceries, fast");
  await page.getByRole("button", { name: /^save$/i }).click();
  await expect(preview.locator("h1, h2").first()).toHaveText("Fresh groceries, fast");
  // The saved page has no trace of the bridge or the outlines.
  await page.getByText("Visual edit", { exact: true }).click();
  const html = await preview.locator("html").evaluate((el) => el.outerHTML);
  // One bridge, the copy added for this view: the saved HTML did not bring a second one.
  expect(html.match(/<script id="__sr-bridge">/g)).toHaveLength(1);
  expect(await preview.locator(".__sr-selected, .__sr-hover, #__sr-visual-style").count()).toBe(0);
});

test("the app is served with a Content-Security-Policy that the builder preview works under", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (m) => {
    if (/content security policy/i.test(m.text())) violations.push(m.text());
  });
  const res = await page.goto("/");
  const csp = res?.headers()["content-security-policy"] ?? "";
  expect(csp).toContain("object-src 'none'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("base-uri 'self'");

  await signIn(page, "/app/projects/p_kirana");
  const preview = page.frameLocator("iframe[title]").first();
  // The previewed app's own inline scripts still run under the policy (it inherits it).
  await expect(preview.locator("body")).toBeVisible();
  expect(await preview.locator("body").evaluate(() => typeof localStorage.setItem)).toBe("function");
  await page.getByText("Visual edit", { exact: true }).click();
  await preview.locator("h1, h2").first().click();
  await expect(page.getByRole("toolbar")).toBeVisible();
  expect(violations).toEqual([]);
});
