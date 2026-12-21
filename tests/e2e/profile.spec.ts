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

test("export, delete and import round-trip the plan", async ({ page }, info) => {
  await quickPlan(page);
  await page.goto("/profile");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export plan" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^runway-plan-\d{4}-\d{2}-\d{2}\.json$/);
  const path = info.outputPath("plan.json");
  await file.saveAs(path);

  await page.getByRole("button", { name: "Delete my plan" }).click();
  const confirm = page.getByRole("alertdialog", { name: "Delete your plan?" });
  await expect(confirm).toBeVisible();
  await confirm.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("heading", { name: "No profile yet" })).toBeVisible();

  await page.getByLabel("Plan file to import").setInputFiles(path);
  await expect(page.getByRole("status")).toHaveText("Plan imported.");
  await expect(page.getByLabel("Money you have now")).toHaveValue("$2,500");
});

test("a bad file is rejected with a plain message and nothing changes", async ({ page }) => {
  await quickPlan(page);
  await page.goto("/profile");
  await page.getByLabel("Plan file to import").setInputFiles({
    name: "nope.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"kind":"something-else"}'),
  });
  await expect(page.getByRole("status")).toContainText("isn't a Runway plan");
  await expect(page.getByLabel("Money you have now")).toHaveValue("$2,500");
});

test("the province on December 31 can differ by year", async ({ page }) => {
  await quickPlan(page);
  await page.goto("/profile");
  const firstYear = page.getByLabel(/Province on December 31, \d{4}/).first();
  await firstYear.selectOption("BC");
  await page.reload();
  await expect(page.getByLabel(/Province on December 31, \d{4}/).first()).toHaveValue("BC");
});

for (const scheme of ["light", "dark"] as const) {
  test(`the profile has no axe violations (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await quickPlan(page);
    await page.goto("/profile");
    await expect(page.getByRole("heading", { name: "Money defaults" })).toBeVisible();
    let { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual(
      [],
    );
    await page.getByRole("button", { name: "Delete my plan" }).click();
    await expect(page.getByRole("alertdialog")).toBeVisible();
    ({ violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze());
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual(
      [],
    );
  });
}
