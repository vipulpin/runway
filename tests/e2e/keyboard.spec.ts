import { expect, test, type Page } from "@playwright/test";
import { APP_ROUTES } from "@/lib/routes";

async function focusedOutlineWidth(page: Page): Promise<number> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el) return 0;
    const style = getComputedStyle(el);
    return style.outlineStyle === "none" ? 0 : parseFloat(style.outlineWidth);
  });
}

test("the first Tab shows the skip link, and Enter jumps to main content", async ({ page }) => {
  await page.goto("/plan");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#main")).toBeFocused();
});

test("every header control is reachable by Tab, with a visible 2 px focus ring", async ({
  page,
}) => {
  await page.goto("/");
  // Below 768 px the links fold behind the Menu button.
  const narrow = (page.viewportSize()?.width ?? 1280) < 768;
  const expected = [
    "Skip to main content",
    "Runway",
    ...(narrow ? ["Menu"] : APP_ROUTES.filter((r) => r.inNav).map((r) => r.label)),
    "Search and commands (Ctrl+K)",
    "Dark theme",
  ];
  for (const name of expected) {
    await page.keyboard.press("Tab");
    const label = await page.evaluate(
      () =>
        document.activeElement?.getAttribute("aria-label") ??
        document.activeElement?.textContent?.trim(),
    );
    expect(label).toBe(name);
    expect(await focusedOutlineWidth(page), `focus ring on "${name}"`).toBeGreaterThanOrEqual(2);
  }
});

test("the current page is marked in the nav", async ({ page }) => {
  await page.goto("/tax");
  const nav = page.getByRole("navigation", { name: "Main" });
  const menu = nav.getByRole("button", { name: "Menu" });
  if (await menu.isVisible()) await menu.click();
  await expect(nav.getByRole("link", { name: "Tax" })).toHaveAttribute("aria-current", "page");
  await expect(nav.locator("[aria-current]")).toHaveCount(1);
});

test("the theme toggle works with Enter and Space and reports its state", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Dark theme" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");

  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await expect(toggle).toHaveAttribute("aria-pressed", "true");

  await page.keyboard.press("Space");
  await expect(page.locator("html")).toHaveClass(/\blight\b/);
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
});

test("settings radio groups work with arrow keys", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/settings");
  const theme = page.getByRole("group", { name: "Theme" });
  await theme.getByRole("radio", { name: "Match my device" }).focus();
  await page.keyboard.press("ArrowDown"); // → Light
  await page.keyboard.press("ArrowDown"); // → Dark
  await expect(theme.getByRole("radio", { name: "Dark" })).toBeChecked();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
});
