import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // "server-only" throws outside Next's server build; route tests import server modules directly.
      "server-only": fileURLToPath(new URL("./tests/unit/empty-module.ts", import.meta.url)),
    },
  },
  test: {
    // Engine and checker tests are plain functions, so they run in Node (fast, no browser).
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/engine/**", "src/ai/**", "src/lib/**", "src/store/**"],
      reporter: ["text", "html"],
    },
  },
});
