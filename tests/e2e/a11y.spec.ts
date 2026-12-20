import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Result } from "axe-core";
import { AXE_TAGS, COLOR_SCHEMES, PAGES } from "./pages";

/** Turn axe violations into a short, readable failure message. */
function describeViolations(violations: Result[]): string {
  return violations
    .map(
      (v) =>
        `[${v.impact}] ${v.id}: ${v.help}\n  ${v.helpUrl}\n` +
        v.nodes.map((n) => `  - ${n.target.join(" ")}\n    ${n.failureSummary ?? ""}`).join("\n"),
    )
    .join("\n\n");
}

/*
 * Every page × light and dark × desktop and mobile (projects in playwright.config.ts).
 * Any violation fails, of any impact: stricter than docs/05's "serious or critical",
 * and free while pages are simple (decided 2026-12-20).
 */
for (const scheme of COLOR_SCHEMES) {
  test.describe(`${scheme} theme`, () => {
    test.use({ colorScheme: scheme });

    for (const { name, path } of PAGES) {
      test(`${name} has no axe violations`, async ({ page }) => {
        await page.goto(path);
        // Make sure the theme really applied, so the dark run truly tests dark colours.
        await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${scheme}\\b`));
        await page.waitForLoadState("networkidle");

        const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
        expect(violations, describeViolations(violations)).toEqual([]);
      });
    }
  });
}

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  for (const { name, path } of PAGES) {
    test(`${name} has no axe violations with reduced motion`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
      expect(violations, describeViolations(violations)).toEqual([]);
    });
  }
});
