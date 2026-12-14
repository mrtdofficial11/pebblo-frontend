import { expect, test } from "@playwright/test";

test("landing page loads with a main heading and no console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});

test("free check: bad address is explained, a real one gets a score", async ({ page }) => {
  await page.goto("/free-check");
  const input = page.getByLabel(/live app's address/i);
  await input.fill("github.com/me/shop");
  await page.getByRole("button", { name: /check my app/i }).click();
  await expect(page.getByText(/for a github link, use import instead/i)).toBeVisible();

  await input.fill("myshop.in");
  await page.getByRole("button", { name: /check my app/i }).click();
  await expect(page.getByText(/checking myshop\.in/i)).toBeVisible();
  await expect(page.getByText("Database rules")).toBeVisible({ timeout: 15_000 });
});

test("unknown pages show the not found page", async ({ page }) => {
  await page.goto("/no-such-page");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: /free check|check/i }).first()).toBeVisible();
});
