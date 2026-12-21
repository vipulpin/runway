import path from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { Recorder } from "./recorder";
import { useScriptedAi } from "./scripted-ai";
import { installStage } from "./stage";

/**
 * Records a ~35 second demo of the real app: npm run demo → demo/out/runway-demo.mp4.
 *
 * The student is made up: a second-year Computer Science co-op student at Waterloo, starting the
 * plan in Winter 2027 and alternating school and work terms. Nothing comes from a real profile.
 * Every number on screen is computed by the engine; the overlay (demo/stage.ts) only adds title
 * cards, a cursor and captions around it.
 */

const OUT = path.resolve("demo/out");
const PAUSE = 280; // after each action, so viewers can follow

test("record the Runway demo", async ({ page }) => {
  test.setTimeout(240_000);
  // Today, so the term list is the same every time the demo is recorded.
  await page.clock.setFixedTime(new Date("2026-12-21T12:00:00-05:00"));
  await useScriptedAi(page, [
    {
      name: "run_rent_scenario",
      args: { term: "Spring 2027", monthlyRent: 1200, city: "Toronto" },
    },
  ]);

  const rec = new Recorder(path.join(OUT, "frames"));
  const pause = (ms = PAUSE) => page.waitForTimeout(ms);

  async function center(target: Locator) {
    const box = await target.boundingBox();
    if (!box) throw new Error("Not on screen");
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  }
  /** Glide the page so the target sits at `at` (0 = top, 1 = bottom) of the screen. */
  async function glide(target: Locator, at = 0.45, ms = 800) {
    const box = await target.boundingBox();
    if (!box) return;
    const y = await page.evaluate(([top, h, a]) => scrollY + top + h / 2 - innerHeight * a, [
      box.y,
      box.height,
      at,
    ] as const);
    await page.evaluate(([to, t]) => window.__stage.scrollTo(to, t), [y, ms] as const);
  }
  async function point(target: Locator, ms?: number) {
    const { x, y } = await center(target);
    await page.evaluate(([px, py, t]) => window.__stage.cursorTo(px, py, t), [x, y, ms] as const);
  }
  async function click(target: Locator, after = PAUSE) {
    await point(target);
    await page.evaluate(() => window.__stage.press());
    await target.click();
    if (after) await pause(after);
  }
  async function type(target: Locator, text: string, delay = 14) {
    await click(target, 120);
    await target.press("Control+A");
    await target.pressSequentially(text, { delay });
    await pause(180);
  }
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
  await page.evaluate(() => window.__stage.clear());
  await click(page.getByRole("link", { name: "Build my plan" }));

  rec.speed(1.35); // form filling plays a bit faster; title cards stay real time
  // ── 3. Five short steps ───────────────────────────────────────────────────────────────────
  await expect(page.getByRole("heading", { name: "Where do you study?" })).toBeVisible();
  await caption("01 / 05", "Your", "school and program");
  await page.getByLabel("School").selectOption("waterloo");
  await type(page.getByLabel("Program"), "Computer Science");
  await click(next(page));

  await expect(
    page.getByRole("heading", { name: "When are you at school and at work?" }),
  ).toBeVisible();
  await caption("02 / 05", "Your", "school and work terms", ", like a transit line");
  await page.getByLabel("First term in your plan").selectOption({ label: "Winter 2027" });
  await click(page.getByRole("button", { name: "Alternate from the start" }));
  const line = page.getByRole("group", { name: "Your terms" });
  const lc = await center(line);
  await page.evaluate(([x, y]) => window.__stage.zoom(x, y, 1.14, 650), [lc.x, lc.y] as const);
  await point(page.getByRole("button", { name: "Spring 2027: Work" }), 450);
  await pause(200);
  void page.evaluate(() => window.__stage.zoom(0, 0, 1, 450));
  await glide(next(page), 0.75, 450);
  await click(next(page));

  await expect(
    page.getByRole("heading", { name: "Where will you live while at school?" }),
  ).toBeVisible();
  await caption("03 / 05", "Where you", "live", " each school year");
  await click(page.getByRole("group", { name: /Year 1/ }).getByText("Off campus"));
  await click(next(page));

  await expect(page.getByRole("heading", { name: "What school costs you" })).toBeVisible();
  await caption("04 / 05", "Costs", "filled in for you", ", edit any line");
  const allIn = page.getByRole("heading", { name: "A 4-month school term, all in" });
  await glide(allIn, 0.55, 550);
  await point(allIn, 400);
  await pause(150);
  await click(next(page));

  await expect(
    page.getByRole("heading", { name: "Co-op pay, student aid and money" }),
  ).toBeVisible();
  await caption("05 / 05", "Co-op pay,", "OSAP", " and what you have now");
  await type(page.getByLabel("Co-op pay per hour"), "28");
  await expect(page.getByText(/a month after income tax/)).toBeVisible();
  await pause(250);
  await click(page.getByText("Yes", { exact: true }));
  await type(page.getByLabel("Grants per school term"), "1800");
  await type(page.getByLabel("Loans per school term"), "2400");
  const have = page.getByLabel("Money you have now");
  await glide(have, 0.55, 400);
  await type(have, "10000");
  await click(page.getByRole("button", { name: "See my plan" }), 0);

  // ── 4. The plan, year by year ─────────────────────────────────────────────────────────────
  rec.speed(1.1);
  await expect(page).toHaveURL(/\/plan$/);
  const years = page.getByRole("heading", { name: "Year by year" });
  await expect(years).toBeVisible();
  await page.evaluate(() => window.__stage.captionOff());
  await glide(years, 0.12, 600);
  await caption("plan", "Every month,", "year by year");
  const bars = page.getByRole("button", { name: /^May 2027, / });
  await click(bars.first());
  await click(page.getByRole("tab", { name: "2028" }));
  await pause(400);

  // ── 5. Ask your plan ──────────────────────────────────────────────────────────────────────
  const ask = page.getByRole("heading", { name: "Ask your plan" });
  await glide(ask, 0.2, 700);
  await caption("ask", "Ask a what-if in", "plain words");
  const question = "Can I afford $1,200 rent in Toronto for my spring term?";
  await type(page.getByLabel("Your question"), question, 10);
  await page.evaluate(() => window.__stage.captionOff());
  rec.speed(1);
  await page.evaluate(
    (q) =>
      window.__stage.reads(
        q,
        [
          { text: "$1,200 rent", label: "rent · a month", tint: "lavender" },
          { text: "Toronto", label: "city", tint: "mint" },
          { text: "spring term", label: "Spring 2027 · work term", tint: "peach" },
        ],
        [
          "your 9 terms",
          "Ontario tax 2027",
          "co-op pay after tax",
          "OSAP loans",
          "rent · food · tuition",
          "every month",
        ],
      ),
    question,
  );
  rec.speed(1.1);
  await page.evaluate(() => window.__stage.clear(600));
  await click(page.getByRole("button", { name: "Ask", exact: true }));
  const chips = page.getByRole("list", { name: "What I changed" });
  await expect(chips).toBeVisible();
  await glide(chips, 0.5, 600);
  const cc = await center(chips);
  await page.evaluate(([x, y]) => window.__stage.zoom(x, y - 60, 1.22, 900), [cc.x, cc.y] as const);
  await point(chips.getByRole("listitem").last(), 600);
  await pause(1100);
  await page.evaluate(() => window.__stage.zoom(0, 0, 1, 600));

  // ── 6. Close ──────────────────────────────────────────────────────────────────────────────
  await page.evaluate(() => window.__stage.captionOff());
  rec.speed(1);
  await page.evaluate(() => window.__stage.outro());

  const frames = await rec.stop();
  expect(frames).toBeGreaterThan(200);
  rec.encode(path.join(OUT, "runway-demo.mp4"));
});
