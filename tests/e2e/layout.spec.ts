import { expect, test } from "@playwright/test";
import { PAGES } from "./pages";

/** Structure axe doesn't fully check (docs/05 "Semantics" and "Zoom and reflow"). */
for (const { name, path } of PAGES) {
  test.describe(name, () => {
    test("has one h1, all landmarks and Canadian English", async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("lang", "en-CA");
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.getByRole("banner")).toHaveCount(1);
      await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(1);
      await expect(page.getByRole("main")).toHaveCount(1);
      await expect(page.getByRole("contentinfo")).toHaveCount(1);
    });

    test("has no horizontal scroll at 320 px (WCAG 1.4.10 reflow)", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  });
}

test("every page has its own title", async ({ page }) => {
  const titles: string[] = [];
  for (const { path } of PAGES) {
    await page.goto(path);
    titles.push(await page.title());
  }
  expect(titles.every((t) => t.includes("Runway"))).toBe(true);
  expect(new Set(titles).size).toBe(titles.length);
});

test("unknown pages return a real 404", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
});
