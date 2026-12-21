import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { AXE_TAGS, COLOR_SCHEMES } from "./pages";

async function quickPlan(page: Page) {
  await page.goto("/start");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel("Money you have now").fill("2500");
  await page.getByRole("button", { name: "See my plan" }).click();
  await expect(page).toHaveURL(/\/plan$/);
}

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(results.violations).toEqual([]);
}

test("tax page: a card per year with how we got this", async ({ page }) => {
  await quickPlan(page);
  await page.goto("/tax");
  const year = page.getByRole("region", { name: /tax year$/ }).first();
  await expect(year).toBeVisible();
  await expect(year.getByText(/^(About \$[\d,]+ back|You may owe about \$[\d,]+)$/)).toBeVisible();
  await year.getByText("How we got this").click();
  await expect(year.getByText(/withheld \(.*\) − income tax owed/)).toBeVisible();
});

test("savings: steps in order, and known TFSA room is used", async ({ page }) => {
  await quickPlan(page);
  await page.goto("/savings");
  await expect(page.getByRole("heading", { name: /^At the end of/ })).toBeVisible();
  const steps = page.getByRole("listitem").getByRole("heading", { level: 3 });
  await expect(steps.first()).toHaveText(/Keep for the terms ahead/);
  await page.getByLabel("I know my TFSA room").check();
  await expect(page.getByLabel("TFSA room", { exact: true })).toBeVisible();
});

test("dashboard: student aid after a work term shows an OSAP notice", async ({ page }) => {
  await quickPlan(page);
  // Add student aid to the last study term in the saved plan.
  await page.evaluate(() => {
    const key = "runway:plan";
    const saved = JSON.parse(localStorage.getItem(key)!);
    const terms = saved.state.plan.terms as { kind: string; studentAid?: number }[];
    const last = [...terms].reverse().find((t) => t.kind === "study")!;
    last.studentAid = 300_000;
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.reload();
  const notice = page.getByRole("region", { name: "Co-op pay and student aid" });
  await expect(notice).toContainText("OSAP counts study-period income over $5,600 a term");
  await expect(notice).toContainText("may have changed");
  await axe(page);
});

for (const scheme of COLOR_SCHEMES) {
  test(`tax, savings and scenarios have no axe violations with a plan (${scheme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await quickPlan(page);
    for (const path of ["/tax", "/savings", "/scenarios"]) {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      await page.waitForTimeout(300);
      await axe(page);
    }
  });
}
