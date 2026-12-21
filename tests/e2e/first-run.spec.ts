import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { SETUP_STEPS } from "./helpers";
import { AXE_TAGS } from "./pages";

/** Landing → setup (five steps) → dashboard, the core promise (docs/01 F1). */
async function buildPlan(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: /Build my plan/ }).click();
  await expect(page.getByRole("heading", { name: "Where do you study?" })).toBeVisible();
  await page
    .getByLabel("School", { exact: true })
    .selectOption({ label: "Wilfrid Laurier University" });
  await expect(page.getByLabel("Province you study in")).toHaveValue("ON");
  // Laurier calls it Business Administration; anything typed works.
  await page.getByLabel("Program").fill("Commerce");
  await page.getByRole("button", { name: "Next", exact: true }).click();

  const termsHeading = page.getByRole("heading", { name: "When are you at school and at work?" });
  await expect(termsHeading).toBeFocused();
  await page.getByRole("button", { name: "Alternate from the start" }).click();
  const line = page.getByRole("group", { name: "Your terms" });
  const first = line.getByRole("button").first();
  await expect(first).toHaveAccessibleName(/: School$/);
  // Keyboard: focus the line, move right, Space switches that stop.
  await first.focus();
  await page.keyboard.press("ArrowRight");
  const second = line.getByRole("button").nth(1);
  await expect(second).toBeFocused();
  await expect(second).toHaveAccessibleName(/: Work$/);
  await page.keyboard.press("Space");
  await expect(second).toHaveAccessibleName(/: School$/);
  await page.keyboard.press("Space");
  await expect(second).toHaveAccessibleName(/: Work$/);
  await page.getByRole("button", { name: "Next", exact: true }).click();

  await expect(
    page.getByRole("heading", { name: "Where will you live while at school?" }),
  ).toBeFocused();
  const year1 = page.getByRole("group", { name: /^Year 1/ });
  await expect(year1.getByRole("radio", { name: /Residence/ })).toBeChecked();
  await page
    .getByRole("group", { name: /^Year 2/ })
    .getByRole("radio", { name: /Off campus/ })
    .check();
  await page.getByRole("button", { name: "Next", exact: true }).click();

  await expect(page.getByRole("heading", { name: "What school costs you" })).toBeFocused();
  await expect(page.getByLabel("Compulsory fees", { exact: true })).toHaveValue("$674.50"); // StatCan ON fees $1,349 ÷ 2
  await expect(page.getByLabel("Residence and meal plan", { exact: true })).toHaveValue("$7,500");
  const rent = page.getByLabel("Rent", { exact: true });
  await expect(rent).toHaveValue("$790"); // StatCan room rent for Kitchener-Cambridge-Waterloo
  await rent.fill("1.1k");
  await page.getByRole("button", { name: "Next", exact: true }).click();

  await expect(
    page.getByRole("heading", { name: "Co-op pay and the money you have" }),
  ).toBeFocused();
  await page.getByLabel("Co-op pay per hour").fill("24");
  await page.getByLabel("Money you have now").fill("$3,500");
  await page.getByRole("button", { name: "See my plan" }).click();
  await expect(page).toHaveURL(/\/plan$/);
}

test("a new student gets from landing to their chart", async ({ page }) => {
  await buildPlan(page);
  await expect(page.getByRole("heading", { level: 2, name: /lowest point|dip to/ })).toBeVisible();
  const years = page.getByRole("tablist", { name: "Choose a year" });
  await expect(years.getByRole("tab", { name: "All years" })).toBeVisible();
  await years.getByRole("tab").first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(years.getByRole("tab").nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("list", { name: "Balance at the end of each month" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Make it more accurate" })).toBeVisible();
  expect(await page.getByRole("button", { name: "Add it" }).count()).toBeGreaterThan(0);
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
  // One year at a time: up to 12 months plus the header row.
  expect(await table.getByRole("row").count()).toBeGreaterThan(8);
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

test("the setup steps have no axe violations", async ({ page }) => {
  test.slow(); // one full scan per step
  await page.goto("/start");
  for (let step = 0; step < SETUP_STEPS; step++) {
    const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual(
      [],
    );
    await page.screenshot({ path: `test-results/screens/start-${step + 1}.png`, fullPage: true });
    if (step < SETUP_STEPS - 1) {
      await page.getByRole("button", { name: "Next", exact: true }).click();
      await expect(page.getByRole("heading", { level: 2 })).toBeFocused();
      await page.waitForTimeout(400); // let the 200 ms step fade finish before checking contrast
    }
  }
});

test("editing the setup from the profile keeps term details", async ({ page }) => {
  await buildPlan(page);
  await page.goto("/profile");
  await expect(page.getByRole("heading", { name: "Your setup" })).toBeVisible();
  await expect(page.getByText("Commerce")).toBeVisible();
  await page.getByRole("link", { name: "Edit your setup" }).click();
  await expect(page.getByLabel("Program")).toHaveValue("Commerce");
  for (let i = 0; i < SETUP_STEPS - 1; i++)
    await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByLabel("Co-op pay per hour")).toHaveValue("$24");
  await page.getByLabel("Money you have now").fill("$9,000");
  await page.getByRole("button", { name: "Update my plan" }).click();
  await expect(page).toHaveURL(/\/plan$/);
  await page.goto("/profile");
  await expect(page.getByText("$9,000")).toBeVisible();
});
