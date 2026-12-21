import { expect, test } from "@playwright/test";

// Not part of the normal run: `SCREENSHOTS=1 npx playwright test screenshots --project=desktop`
// refreshes the README images in docs/images/.
test.skip(!process.env.SCREENSHOTS, "set SCREENSHOTS=1 to refresh the README images");

for (const scheme of ["light", "dark"] as const) {
  test(`README image: plan page, ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/start");
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "Next" }).click();
    // A realistic-looking example: savings (an RESP or summer jobs) and a shared room.
    await page.getByLabel("Monthly rent").fill(process.env.RENT ?? "700");
    await page.getByLabel("Money you have now").fill(process.env.MONEY ?? "30000");
    await page.getByRole("button", { name: "See my plan" }).click();
    await expect(page).toHaveURL(/\/plan$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `docs/images/plan-${scheme}.png` });
  });
}
