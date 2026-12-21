import { defineConfig, devices } from "@playwright/test";

const PORT = 3210;
const isCI = !!process.env.CI;
// Point at another server (e.g. one started with a GEMINI_API_KEY) to run against it instead.
const external = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI
    ? [["github"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: external ?? `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  // Test the production build, which is what users get (dev mode adds overlays and is slower).
  // CI builds in an earlier step; locally we build first so tests never run against stale code.
  webServer: external
    ? undefined
    : {
        command: isCI
          ? `npm run start -- -p ${PORT}`
          : `npm run build && npm run start -- -p ${PORT}`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: !isCI,
        timeout: 180_000,
      },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
    // 360 px is the narrowest phone the design supports (docs/04).
    {
      name: "mobile",
      use: { ...devices["Desktop Chrome"], viewport: { width: 360, height: 740 } },
    },
  ],
});
