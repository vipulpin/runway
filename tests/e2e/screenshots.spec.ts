import { expect, test } from "@playwright/test";
import { quickPlan } from "./helpers";

// Not part of the normal run: `SCREENSHOTS=1 npx playwright test screenshots --project=desktop`
// refreshes the README images in docs/images/.
test.skip(!process.env.SCREENSHOTS, "set SCREENSHOTS=1 to refresh the README images");

for (const scheme of ["light", "dark"] as const) {
  test(`README image: plan page, ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 900 });
    // A realistic-looking example: savings (an RESP or summer jobs), defaults for the rest.
    await quickPlan(page, process.env.MONEY ?? "30000");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `docs/images/plan-${scheme}.png` });
  });
}
