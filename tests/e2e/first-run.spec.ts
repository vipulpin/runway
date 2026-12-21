import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { AXE_TAGS } from "./pages";

/** Landing → five answers → dashboard, the core promise (docs/01 F1). Keyboard only. */
async function buildPlan(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: /Build my plan/ }).click();
  await expect(page.getByRole("heading", { name: "Where do you study?" })).toBeVisible();
  await page
    .getByLabel("School", { exact: true })
    .selectOption({ label: "Wilfrid Laurier University" });
  await expect(page.getByLabel("Province you study in")).toHaveValue("ON");
  await page.getByLabel("Program area").selectOption({ label: "Business or commerce" });
  await page.getByRole("button", { name: "Next" }).click();

  const termsHeading = page.getByRole("heading", { name: "When are you at school and at work?" });
  await expect(termsHeading).toBeFocused();
  await page.getByRole("button", { name: "Alternate from the start" }).click();
  await page.getByRole("button", { name: "Next" }).click();

  await expect(page.getByRole("heading", { name: "Rent and money" })).toBeFocused();
  const rent = page.getByLabel("Monthly rent");
  await expect(rent).toHaveValue("$790"); // StatCan room rent for Kitchener-Cambridge-Waterloo
  await rent.fill("1.1k");
  await page.getByLabel("Money you have now").fill("$3,500");
  await page.getByRole("button", { name: "See my plan" }).click();
  await expect(page).toHaveURL(/\/plan$/);
}

test("a new student gets from landing to their chart", async ({ page }) => {
  await buildPlan(page);
  await expect(page.getByRole("heading", { level: 2, name: /lowest point|dip to/ })).toBeVisible();
  await expect(page.getByRole("figure", { name: /Balance chart/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Make it more accurate" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add it" })).toHaveCount(3);
  await page.screenshot({ path: "test-results/screens/dashboard.png", fullPage: true });
});

test("the plan survives a reload (saved in the browser)", async ({ page }) => {
  await buildPlan(page);
  await page.reload();
  await expect(page.getByRole("heading", { level: 2, name: /lowest point|dip to/ })).toBeVisible();
});

test("the table view shows every month", async ({ page }) => {
  await buildPlan(page);
  await page.getByRole("button", { name: "View as table" }).click();
  const table = page.getByRole("table");
  await expect(table.getByRole("columnheader", { name: "Balance" })).toBeVisible();
  expect(await table.getByRole("row").count()).toBeGreaterThan(30);
});

test("editing a term's pay updates the plan, and Escape returns focus", async ({ page }) => {
  await buildPlan(page);
  const hero = page.getByRole("heading", { level: 2, name: /lowest point|dip to/ });
  const before = await hero.textContent();
  const firstWork = page
    .getByRole("region", { name: "Terms, scrollable" })
    .getByRole("button")
    .nth(1);
  await firstWork.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.screenshot({ path: "test-results/screens/drawer.png" });
  await dialog.getByLabel("Pay per hour").fill("45");
  await dialog.getByLabel("Rent while working").fill("400");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(firstWork).toBeFocused();
  await expect(hero).not.toHaveText(before ?? "");
});

for (const scheme of ["light", "dark"] as const) {
  test(`the dashboard and drawer have no axe violations (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await buildPlan(page);
    await page.waitForLoadState("networkidle");
    let { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual(
      [],
    );

    await page.getByRole("button", { name: "Add it" }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByText("More details").click();
    ({ violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze());
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual(
      [],
    );
  });
}

test("the first-run steps have no axe violations", async ({ page }) => {
  await page.goto("/start");
  for (let step = 0; step < 3; step++) {
    const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual(
      [],
    );
    await page.screenshot({ path: `test-results/screens/start-${step + 1}.png`, fullPage: true });
    if (step < 2) {
      await page.getByRole("button", { name: "Next" }).click();
      await expect(page.getByRole("heading", { level: 2 })).toBeFocused();
      await page.waitForTimeout(400); // let the 200 ms step fade finish before checking contrast
    }
  }
});
