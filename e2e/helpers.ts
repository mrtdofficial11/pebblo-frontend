import { expect, type Page } from "@playwright/test";

/** Fill and send the login form (mock rules: any email, 8+ character password). */
export async function logIn(page: Page) {
  await page.getByLabel("Email").fill("asha@example.com");
  await page.getByLabel("Password", { exact: true }).fill("password123");
  await page.getByRole("button", { name: /^log in/i }).click();
}

/** Open the login page, sign in, land in the app, then go to `next`. */
export async function signIn(page: Page, next = "/app") {
  await page.goto("/app/login");
  await logIn(page);
  await expect(page).toHaveURL(/\/app(\/projects)?\/?$/);
  if (next !== "/app") await page.goto(next);
}
