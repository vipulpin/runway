import path from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { Recorder } from "./recorder";
import { installStage } from "./stage";

/**
 * Records a short demo of the real app: npm run demo → demo/out/runway-demo.mp4.
 *
 * The student is made up: a second-year Computer Science co-op student at Waterloo, starting the
 * plan in Winter 2027 and alternating school and work terms. Nothing comes from a real profile.
 * Every number on screen is computed by the engine; the overlay (demo/stage.ts) only adds title
 * cards, a cursor, captions and spotlights around it, and its words never contain a number.
 */

const OUT = path.resolve("demo/out");
const PAUSE = 600; // after each action, in real time (the form plays a little faster)

test("record the Runway demo", async ({ page }) => {
  test.setTimeout(300_000);
  // Today, so the term list is the same every time the demo is recorded.
  await page.clock.setFixedTime(new Date("2026-12-21T12:00:00-05:00"));

  const rec = new Recorder(path.join(OUT, "frames"));
  const pause = (ms = PAUSE) => page.waitForTimeout(ms);

  async function box(target: Locator) {
    const b = await target.boundingBox();
    if (!b) throw new Error("Not on screen");
    return b;
  }
  /** Glide the page so the target sits at `at` (0 = top, 1 = bottom) of the screen. */
  async function glide(target: Locator, at = 0.45, ms = 800) {
    const b = await box(target);
    const y = await page.evaluate(([top, h, a]) => scrollY + top + h / 2 - innerHeight * a, [
      b.y,
      b.height,
      at,
    ] as const);
    await page.evaluate(([to, t]) => window.__stage.scrollTo(to, t), [y, ms] as const);
  }
  async function point(target: Locator, ms?: number) {
    const b = await box(target);
    await page.evaluate(([x, y, t]) => window.__stage.cursorTo(x, y, t), [
      b.x + b.width / 2,
      b.y + b.height / 2,
      ms,
    ] as const);
  }
  async function click(target: Locator, after = PAUSE) {
    await point(target);
    await page.evaluate(() => window.__stage.press());
    await target.click();
    if (after) await pause(after);
  }
  async function type(target: Locator, text: string, delay = 45) {
    await click(target, 150);
    await target.press("Control+A");
    await target.pressSequentially(text, { delay });
    await pause(350);
  }
  /** Dim everything but the target and explain it in plain words. */
  async function spot(target: Locator, title: string, text: string, hold = 2300) {
    const b = await box(target);
    await page.evaluate((a) => window.__stage.spot(...a), [
      b.x,
      b.y,
      b.width,
      b.height,
      title,
      text,
    ] as const);
    await pause(hold);
  }
  const spotOff = () => page.evaluate(() => window.__stage.spotOff());
  const caption = (step: string, before: string, strong: string, after = "") =>
    page.evaluate((a) => window.__stage.caption(...a), [step, before, strong, after] as const);
  const next = (p: Page) => p.getByRole("button", { name: "Next", exact: true });

  // ── 1. The hook and the name ──────────────────────────────────────────────────────────────
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Build my plan" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.evaluate(installStage);
  await page.evaluate(() => {
    (window as unknown as { hooked: Promise<void> }).hooked = window.__stage.hook();
  });
  await rec.start(page);
  await page.evaluate(() => (window as unknown as { hooked: Promise<void> }).hooked);
  await page.evaluate(() => window.__stage.brand());

  // ── 2. Landing → Build my plan ────────────────────────────────────────────────────────────
  await page.evaluate(() => window.__stage.cursorShow(innerWidth * 0.62, innerHeight * 0.8));
  await page.evaluate(() => window.__stage.clear(900));
  await pause(700);
  await click(page.getByRole("link", { name: "Build my plan" }));

  // ── 3. Five short steps, played a little faster ───────────────────────────────────────────
  rec.speed(1.3);
  await expect(page.getByRole("heading", { name: "Where do you study?" })).toBeVisible();
  await caption("Step 1 of 5", "Pick your school and", "type your program");
  await pause(500);
  await page.getByLabel("School").selectOption("waterloo");
  await type(page.getByLabel("Program"), "Computer Science");
  await click(next(page));

  await expect(
    page.getByRole("heading", { name: "When are you at school and at work?" }),
  ).toBeVisible();
  await caption("Step 2 of 5", "Set which terms are", "school and which are work");
  await page.getByLabel("First term in your plan").selectOption({ label: "Winter 2027" });
  await pause(400);
  await click(page.getByRole("button", { name: "Alternate from the start" }));
  const line = await box(page.getByRole("group", { name: "Your terms" }));
  await page.evaluate(([x, y]) => window.__stage.zoom(x, y, 1.14, 800), [
    line.x + line.width / 2,
    line.y + line.height / 2,
  ] as const);
  await point(page.getByRole("button", { name: "Spring 2027: Work" }), 600);
  await pause(900);
  void page.evaluate(() => window.__stage.zoom(0, 0, 1, 600));
  await glide(next(page), 0.75, 600);
  await click(next(page));

  await expect(
    page.getByRole("heading", { name: "Where will you live while at school?" }),
  ).toBeVisible();
  await caption("Step 3 of 5", "Choose", "where you live", " each school year");
  await pause(400);
  await click(page.getByRole("group", { name: /Year 1/ }).getByText("Off campus"));
  await click(next(page));

  await expect(page.getByRole("heading", { name: "What school costs you" })).toBeVisible();
  await caption("Step 4 of 5", "Tuition, rent and food are", "filled in for you");
  await point(page.getByLabel("Tuition", { exact: true }));
  await pause(700);
  const allIn = page.getByRole("heading", { name: "A 4-month school term, all in" });
  await glide(allIn, 0.55, 700);
  await point(allIn, 500);
  await pause(700);
  await click(next(page));

  await expect(
    page.getByRole("heading", { name: "Co-op pay, student aid and money" }),
  ).toBeVisible();
  await caption("Step 5 of 5", "Add your", "co-op pay, OSAP", " and savings");
  await type(page.getByLabel("Co-op pay per hour"), "28");
  const takeHome = page.getByText(/a month after income tax/);
  await expect(takeHome).toBeVisible();
  await point(takeHome, 500);
  await pause(900);
  await click(page.getByText("Yes", { exact: true }));
  await type(page.getByLabel("Grants per school term"), "1800");
  await type(page.getByLabel("Loans per school term"), "2400");
  const have = page.getByLabel("Money you have now");
  await glide(have, 0.55, 500);
  await type(have, "10000");
  await click(page.getByRole("button", { name: "See my plan" }), 0);

  // ── 4. The results, one thing at a time ───────────────────────────────────────────────────
  rec.speed(1);
  await expect(page).toHaveURL(/\/plan$/);
  const years = page.getByRole("heading", { name: "Year by year" });
  await expect(years).toBeVisible();
  await page.evaluate(() => window.__stage.captionOff());
  await pause(900);
  await spot(
    page.locator("section[aria-labelledby='hero-heading']"),
    "Your tightest month",
    "The lowest your bank balance gets, and when. Safe means you never go below zero.",
  );
  await spotOff();
  await glide(years, 0.1, 900);
  const panel = page.getByRole("tabpanel");
  const tiles = panel.locator("dl").first().locator(":scope > div");
  await spot(
    tiles.nth(0),
    "Money in this year",
    "Co-op pay after tax, plus your OSAP grants and loans.",
  );
  await spot(
    panel.getByRole("heading", { name: "Where it goes" }).locator(".."),
    "Where it goes",
    "Tuition and fees, rent, food and books, added up for the year.",
    3000,
  );
  await spot(
    tiles.nth(3),
    "Owed to the government",
    "Your OSAP loans so far. No interest while you're in school or on co-op.",
  );
  await spotOff();
  await click(page.getByRole("tab", { name: "2028" }), 900);
  await spot(
    tiles.nth(3),
    "It adds up each school year",
    "Every term of OSAP loans is added to what you'll pay back.",
  );
  await spotOff();
  const aid = page.locator("section[aria-labelledby='aid-card-heading']");
  await glide(aid, 0.4, 1000);
  await spot(
    aid.locator("dl").first(),
    "After you graduate",
    "Payments start six months after school ends. This is your monthly payment.",
    3000,
  );
  await spotOff();

  // ── 5. Close ──────────────────────────────────────────────────────────────────────────────
  await page.evaluate(() => window.__stage.captionOff());
  await page.evaluate(() => window.__stage.outro());

  const frames = await rec.stop();
  expect(frames).toBeGreaterThan(200);
  rec.encode(path.join(OUT, "runway-demo.mp4"));
});
