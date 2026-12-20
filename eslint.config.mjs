import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import jsxA11y from "eslint-plugin-jsx-a11y";

export default defineConfig([
  ...nextVitals,
  ...nextTs,

  // Next already registers the jsx-a11y plugin with a light rule set.
  // We layer the plugin's *strict* rules on top (docs/05_ACCESSIBILITY.md).
  {
    name: "runway/jsx-a11y-strict",
    files: ["**/*.{jsx,tsx}"],
    rules: jsxA11y.flatConfigs.strict.rules,
  },

  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    ".venv/**",
    "data-pipeline/**",
    "next-env.d.ts",
  ]),
]);
