import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { AXE_TAGS } from "./pages";

async function quickPlan(page: Page) {
  await page.goto("/start");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel("Money you have now").fill("2500");
  await page.getByRole("button", { name: "See my plan" }).click();
  await expect(page).toHaveURL(/\/plan$/);
}

test("mobile menu: opens, links work, Escape closes and returns focus", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Menu" });
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("link", { name: "Tax" })).toBeHidden();
  await menu.click();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(results.violations).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await menu.click();
  await page.getByRole("link", { name: "Tax" }).click();
  await expect(page).toHaveURL(/\/tax$/);
  await expect(page.getByRole("link", { name: "Tax" })).toBeHidden();
});

test("command palette: Ctrl+K, type, arrow keys and Enter go to a page", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const box = page.getByRole("combobox", { name: "Search pages, terms and actions" });
  await expect(box).toBeFocused();
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(results.violations).toEqual([]);
  await box.fill("sav");
  await expect(page.getByRole("option", { selected: true })).toHaveText("Savings");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/savings$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("command palette: open a term's drawer from another page", async ({ page }) => {
  await quickPlan(page);
  await page.goto("/tax");
  await page.getByRole("button", { name: "Search and commands (Ctrl+K)" }).click();
  await page.getByRole("combobox").fill("work term");
  const first = page.getByRole("option").first();
  const label = (await first.textContent())!.replace(/ \(work term\)$/, "");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/plan$/);
  await expect(page.getByRole("dialog", { name: new RegExp(label) })).toBeVisible();
});

test("command palette: no matches says so, and Escape closes it", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill("zzzz");
  await expect(page.getByText(/^No matches\./)).toBeVisible();
  await expect(page.getByRole("combobox")).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("the hero number lands on the engine's value, even with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await quickPlan(page);
  const heading = page.locator("#hero-heading");
  await expect(heading).toHaveText(/(You dip to|Your lowest point is) -?\$[\d,]+/);
  // Visible digits and the screen-reader copy agree.
  const shown = await heading.locator("[aria-hidden=true]").textContent();
  const spoken = await heading.locator(".sr-only").textContent();
  expect(shown).toBe(spoken);
});
