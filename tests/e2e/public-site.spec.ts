import { test, expect } from "@playwright/test";
import { expectNoHorizontalOverflow } from "./helpers";

test.describe("public website", () => {
  test("serves the homepage with site identity, navigation, and affiliate-safe CTAs", async ({
    page,
  }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);

    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
    await expect(page.locator("h1").first()).toBeVisible();

    const body = await page.locator("body").innerText();
    expect(body).toMatch(/Nook & Note|Updated Journal/);

    // Affiliate is disabled by default, so no live Amazon sponsored CTA should render.
    const sponsoredLinks = page.locator('a[rel*="sponsored"]');
    expect(await sponsoredLinks.count()).toBe(0);
  });

  test("serves main browsing and trust pages without horizontal overflow", async ({
    page,
  }) => {
    const routes = [
      "/",
      "/products",
      "/categories",
      "/collections",
      "/blog",
      "/search?q=desk",
      "/about",
      "/contact",
      "/privacy-policy",
      "/terms-and-conditions",
      "/affiliate-disclosure",
      "/methodology",
    ];

    for (const route of routes) {
      const response = await page.goto(route);
      expect(response?.status(), route).toBeLessThan(400);
      await expect(page.locator("h1").first(), route).toBeVisible();
      await expectNoHorizontalOverflow(page);
    }
  });

  test("displays sample seeded content across products, categories, collections, and guides", async ({
    page,
  }) => {
    const productResponse = await page.goto("/products/sample-bamboo-desk-organizer");
    test.skip(!productResponse || productResponse.status() === 404, "Sample data not seeded.");

    await expect(
      page.getByRole("heading", { name: /Sample Bamboo Desk Organizer/i }).first()
    ).toBeVisible();
    await expect(
      page.locator("body")
    ).toContainText(/not yet enrolled|Amazon Associates programme/i);
    expect(await page.locator('a[rel*="sponsored"]').count()).toBe(0);

    await page.goto("/categories/sample-desk-essentials");
    await expect(
      page.getByRole("heading", { name: /Sample Desk Essentials/i }).first()
    ).toBeVisible();

    await page.goto("/collections/sample-small-desk-setup");
    await expect(
      page.getByRole("heading", { name: /Sample Small Desk Setup/i }).first()
    ).toBeVisible();

    await page.goto("/blog/sample-guide-compact-study-desk");
    await expect(
      page.getByRole("heading", { name: /Setting Up a Compact Study Desk/i }).first()
    ).toBeVisible();
    await expect(page.locator("article").first()).toContainText(/compact|desk/i);
  });

  test("search returns relevant published results and handles hostile query characters", async ({
    page,
  }) => {
    await page.goto("/search?q=desk");
    const headings = page.getByRole("heading");
    await expect(headings.first()).toBeVisible();
    await expect(page.locator("body")).toContainText(/result/i);

    await page.goto("/search?q=((((%5C");
    const response = page.url();
    expect(response).toContain("/search");
    await expect(page.locator("h1").first()).toBeVisible();
  });

  test("remains usable at a narrow mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/");
    await expectNoHorizontalOverflow(page);

    const menuButton = page.getByRole("button", { name: /menu|navigation/i }).first();
    if (await menuButton.isVisible().catch(() => false)) {
      await menuButton.click();
      await expect(page.getByRole("navigation").first()).toBeVisible();
    }

    await page.goto("/products");
    await expectNoHorizontalOverflow(page);
  });
});
