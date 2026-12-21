/**
 * Every page in the app. The nav and the accessibility tests both read from this list,
 * so a new page can't be added without being checked by axe.
 */
export interface AppRoute {
  path: string;
  label: string;
  /** Shown in the main navigation. */
  inNav: boolean;
}

export const APP_ROUTES: readonly AppRoute[] = [
  { path: "/", label: "Home", inNav: false },
  { path: "/start", label: "Start", inNav: false },
  { path: "/plan", label: "Plan", inNav: true },
  { path: "/offers", label: "Offers", inNav: true },
  { path: "/tax", label: "Tax", inNav: true },
  { path: "/savings", label: "Savings", inNav: true },
  { path: "/scenarios", label: "Scenarios", inNav: true },
  { path: "/profile", label: "Profile", inNav: true },
  { path: "/settings", label: "Settings", inNav: true },
  { path: "/privacy", label: "Privacy", inNav: false },
];
