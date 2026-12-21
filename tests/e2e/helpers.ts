import { expect, type Page } from "@playwright/test";

export const SETUP_STEPS = 5;

/** The quickest path through setup: accept every default, type the money you have. */
export async function quickPlan(page: Page, money = "2500") {
  await page.goto("/start");
  for (let i = 0; i < SETUP_STEPS - 1; i++) {
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText(`Step ${i + 2} of ${SETUP_STEPS}`)).toBeVisible();
  }
  await page.getByLabel("Money you have now").fill(money);
  await page.getByRole("button", { name: "See my plan" }).click();
  await expect(page).toHaveURL(/\/plan$/);
}
