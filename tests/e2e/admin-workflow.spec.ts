import { test, expect } from "@playwright/test";
import {
  expectNoHorizontalOverflow,
  getAdminCredentials,
  signInAsAdmin,
} from "./helpers";

test.describe("super admin authentication and shared workspace", () => {
  test("protects admin pages from unauthenticated visitors", async ({ page }) => {
    await page.goto("/admin/dashboard");
    await page.waitForURL("**/admin/login**");
    await expect(page.getByRole("heading", { name: "Super Admin Sign In" })).toBeVisible();

    await page.goto("/admin/products");
    await page.waitForURL("**/admin/login**");
  });

  test("rejects invalid credentials with a safe generic message", async ({ page }) => {
    await page.goto("/admin/login");
    await page.locator('form[data-hydrated="true"]').waitFor({ state: "visible" });
    await page.getByLabel("Email address").fill("unknown-admin@invalid.test");
    await page.getByLabel("Password", { exact: true }).fill("WrongPassword123");
    await page.getByRole("button", { name: "Sign in to dashboard" }).click();
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: /Invalid email or password|Too many/i })
    ).toBeVisible();
  });

  test("both Super Admin accounts sign in and see the shared workspace", async ({ page }) => {
    const admin1 = getAdminCredentials(1);
    const admin2 = getAdminCredentials(2);
    test.skip(!admin1 || !admin2, "Seeded admin credentials are not available.");

    await signInAsAdmin(page, admin1!);
    await expect(page.getByRole("link", { name: "Products" }).first()).toBeVisible();
    await page.goto("/admin/products");
    await expect(page.getByRole("heading", { name: /products/i }).first()).toBeVisible();
    await expect(page.locator("body")).toContainText(/Sample Bamboo Desk Organizer/i);
    await expectNoHorizontalOverflow(page);

    await page.getByRole("button", { name: /sign out|log out/i }).first().click();
    await page.waitForURL("**/admin/login**");

    await signInAsAdmin(page, admin2!);
    await page.goto("/admin/products");
    await expect(page.locator("body")).toContainText(/Sample Bamboo Desk Organizer/i);
    await page.goto("/admin/activity");
    await expect(page.getByRole("heading", { name: /activity/i }).first()).toBeVisible();
  });

  test("admin navigation reaches every operational section", async ({ page }) => {
    const admin1 = getAdminCredentials(1);
    test.skip(!admin1, "Seeded admin credentials are not available.");

    await signInAsAdmin(page, admin1!);

    const sections: Array<[string, RegExp]> = [
      ["/admin/readiness", /amazon associates readiness/i],
      ["/admin/products", /products/i],
      ["/admin/categories", /categories/i],
      ["/admin/collections", /collections/i],
      ["/admin/articles", /buying guides|articles/i],
      ["/admin/media", /media/i],
      ["/admin/media/register", /image source.*rights register/i],
      ["/admin/homepage", /homepage/i],
      ["/admin/affiliate", /affiliate/i],
      ["/admin/analytics", /analytics/i],
      ["/admin/activity", /activity/i],
      ["/admin/settings", /settings/i],
      ["/admin/account", /account/i],
    ];

    for (const [route, headingPattern] of sections) {
      const response = await page.goto(route);
      expect(response?.status(), route).toBeLessThan(400);
      await expect(page.getByRole("heading", { name: headingPattern }).first()).toBeVisible();
      await expectNoHorizontalOverflow(page);
    }
  });

  test("shows database-backed Amazon readiness and the media rights register", async ({
    page,
  }) => {
    const admin1 = getAdminCredentials(1);
    test.skip(!admin1, "Seeded admin credentials are not available.");

    await signInAsAdmin(page, admin1!);

    const readinessResponse = await page.goto("/admin/readiness");
    expect(readinessResponse?.status()).toBeLessThan(400);
    await expect(
      page.getByRole("heading", { name: /amazon associates readiness/i }).first()
    ).toBeVisible();
    await expect(page.locator("body")).toContainText(
      /Internal, database-backed preparation checklist/i
    );
    await expect(page.locator("body")).toContainText(
      /does not predict, guarantee, or estimate Amazon Associates approval/i
    );
    await expect(page.locator("body")).toContainText(
      /Genuine content targets/i
    );
    await expect(page.locator("body")).toContainText(
      /Remaining gaps and blockers/i
    );
    await expectNoHorizontalOverflow(page);

    const registerResponse = await page.goto("/admin/media/register");
    expect(registerResponse?.status()).toBeLessThan(400);
    await expect(
      page.getByRole("heading", { name: /image source & rights register/i }).first()
    ).toBeVisible();
    await expect(page.locator("body")).toContainText(
      /Usage references/i
    );
    await expect(page.locator("body")).toContainText(
      /Commercial use/i
    );
    await expect(page.locator("body")).toContainText(
      /VERIFIED/i
    );
    await expectNoHorizontalOverflow(page);
  });
});
