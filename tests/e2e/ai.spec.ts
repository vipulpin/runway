import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { AXE_TAGS } from "./pages";

/**
 * The normal e2e server has no Gemini key, like a deploy without one: AI features are hidden and
 * nothing calls the AI routes. To test the AI UI, start a server with any GEMINI_API_KEY and run
 * with E2E_BASE_URL pointing at it; replies are mocked here, so Gemini is never called.
 */
async function quickPlan(page: Page) {
  await page.goto("/start");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel("Money you have now").fill("2500");
  await page.getByRole("button", { name: "See my plan" }).click();
  await expect(page).toHaveURL(/\/plan$/);
}

test("with AI off, the plan works and nothing is sent to the AI routes", async ({ page }) => {
  const aiCalls: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/")) aiCalls.push(r.url());
  });
  await quickPlan(page);
  const ask = page.getByRole("heading", { name: "Ask your plan" });
  test.skip(await ask.isVisible(), "This server has AI turned on.");
  await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
  await page.waitForTimeout(1200); // longer than the summary debounce
  expect(aiCalls).toEqual([]);
  await expect(page.getByText("Written by AI from your plan's numbers")).toHaveCount(0);
});

test("with AI on: summary, an answer with chips, and save as scenario", async ({ page }) => {
  let sentPlan = "";
  await page.route("**/api/summary", (route) =>
    route.fulfill({
      json: { status: "ok", source: "ai", text: "Your money lasts the whole plan." },
    }),
  );
  await page.route("**/api/ask", async (route) => {
    sentPlan = route.request().postData() ?? "";
    const body = JSON.parse(sentPlan) as { plan: { terms: { id: string; kind: string }[] } };
    const work = body.plan.terms.find((t) => t.kind === "work")!;
    await route.fulfill({
      json: {
        status: "ok",
        source: "ai",
        text: "Your lowest point would be $1,000.",
        changes: ["Work term", "$1,200 rent"],
        change: { type: "rent", term: work.id, monthlyRent: 120_000 },
      },
    });
  });
  await quickPlan(page);
  const askHeading = page.getByRole("heading", { name: "Ask your plan" });
  test.skip(!(await askHeading.isVisible()), "This server has AI turned off (no GEMINI_API_KEY).");

  await expect(page.getByText("Your money lasts the whole plan.")).toBeVisible();
  await page.getByLabel("Your question").fill("What if my rent were $1,200?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByText("Your lowest point would be $1,000.")).toBeVisible();
  await expect(page.getByRole("list", { name: "What I changed" }).getByRole("listitem")).toHaveText(
    ["Work term", "$1,200 rent"],
  );
  expect(sentPlan).not.toMatch(/company|roleTitle/);

  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(results.violations).toEqual([]);

  await page.getByRole("button", { name: "Save as scenario" }).click();
  await page.getByRole("link", { name: "See your scenarios" }).click();
  await expect(page.getByRole("rowheader", { name: "Work term · $1,200 rent" })).toBeVisible();
  await expect(page.getByRole("rowheader", { name: "Your plan now" })).toBeVisible();
});

test("scenarios page explains itself when empty", async ({ page }) => {
  await page.goto("/scenarios");
  await expect(page.getByRole("heading", { name: "No scenarios yet" })).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(results.violations).toEqual([]);
});
