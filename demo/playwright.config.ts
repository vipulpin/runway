import { defineConfig, devices } from "@playwright/test";

/**
 * The demo recording (npm run demo). 1280×720 at 1.5× pixel density gives a 1920×1080 video
 * with the app at a readable size. AI is off (no key), as the demo shows only the engine.
 */
const PORT = 3220;

export default defineConfig({
  testDir: ".",
  testMatch: "record.spec.ts",
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1.5,
    reducedMotion: "no-preference",
  },
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 300_000,
  },
});
