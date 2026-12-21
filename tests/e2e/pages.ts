import { APP_ROUTES } from "@/lib/routes";

/** Every page to test: all app routes plus the 404 page. */
export const PAGES = [
  ...APP_ROUTES.map((r) => ({ name: r.path, path: r.path })),
  { name: "404", path: "/this-page-does-not-exist" },
];

/** WCAG 2.0, 2.1 and 2.2, levels A and AA, plus axe's best-practice rules. */
export const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

/** The app is light only; a dark OS setting must still render the light theme correctly. */
export const COLOR_SCHEMES = ["light", "dark"] as const;
