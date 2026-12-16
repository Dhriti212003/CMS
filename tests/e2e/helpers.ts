import path from "node:path";
import { expect, type Page } from "@playwright/test";
import dotenv from "dotenv";

dotenv.config({ path: path.join(process.cwd(), ".env") });

export interface AdminCredentials {
  email: string;
  password: string;
}

export function getAdminCredentials(index: 1 | 2): AdminCredentials | null {
  const email = process.env[`SEED_ADMIN_${index}_EMAIL`];
  const password = process.env[`SEED_ADMIN_${index}_PASSWORD`];
  if (!email || !password) return null;
  return { email, password };
}

export async function signInAsAdmin(
  page: Page,
  credentials: AdminCredentials
): Promise<void> {
  await page.goto("/admin/login");
  await page.locator('form[data-hydrated="true"]').waitFor({ state: "visible" });
  await page.getByLabel("Email address").fill(credentials.email);
  await page.getByLabel("Password", { exact: true }).fill(credentials.password);
  await page.getByRole("button", { name: "Sign in to dashboard" }).click();
  await page.waitForURL("**/admin/dashboard");
  await expect(page.getByRole("heading", { name: "Dashboard Overview" })).toBeVisible();
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return Math.max(doc.scrollWidth, document.body.scrollWidth) - doc.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(1);
}
