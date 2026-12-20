import { expect, test, type Page } from "@playwright/test";

/** How long the landing page's main button takes to animate, in seconds. */
async function buttonTransitionSeconds(page: Page): Promise<number> {
  const button = page.getByRole("link", { name: /Build my plan/ });
  return button.evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration));
}

test.describe("with no motion preference", () => {
  test.use({ reducedMotion: "no-preference" });

  test("buttons use short, purposeful transitions (100–350 ms)", async ({ page }) => {
    await page.goto("/");
    const seconds = await buttonTransitionSeconds(page);
    expect(seconds).toBeGreaterThanOrEqual(0.1);
    expect(seconds).toBeLessThanOrEqual(0.35);
  });
});

test.describe("with the OS set to reduce motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("transitions become instant", async ({ page }) => {
    await page.goto("/");
    expect(await buttonTransitionSeconds(page)).toBeLessThan(0.001);
  });
});

test.describe("with the in-app Reduce motion setting", () => {
  test.use({ reducedMotion: "no-preference" });

  test("transitions become instant, and the choice survives a reload", async ({ page }) => {
    await page.goto("/settings");
    await page.getByRole("radio", { name: "Reduce motion" }).check();
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");

    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
    expect(await buttonTransitionSeconds(page)).toBeLessThan(0.001);
  });
});
