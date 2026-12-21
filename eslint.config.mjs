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
    rules: {
      ...jsxA11y.flatConfigs.strict.rules,
      // Scrollable areas (timeline, data table) must be focusable so keyboard users can scroll
      // them (WCAG 2.1.1; axe "scrollable-region-focusable"). Allowed only with role="region".
      "jsx-a11y/no-noninteractive-tabindex": ["error", { tags: [], roles: ["tabpanel", "region"] }],
    },
  },

  // The engine is pure (see src/engine/README.md): no UI, no I/O, no clock, no randomness.
  // tests/unit/engine-purity.test.ts checks the same thing a second way.
  {
    name: "runway/engine-purity",
    files: ["src/engine/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["react", "react/*", "react-dom", "react-dom/*", "next", "next/*"],
              message: "The engine is pure: no React or Next. Put UI code in src/components.",
            },
            {
              group: ["@/store/*", "@/components/*", "@/app/*", "@/ai/*"],
              message:
                "The engine can't depend on app code. App code calls the engine, not the reverse.",
            },
            {
              group: ["node:*", "fs", "path", "http", "https", "os"],
              message: "The engine does no I/O.",
            },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        ...["fetch", "window", "document", "localStorage", "sessionStorage", "navigator"].map(
          (name) => ({ name, message: "The engine does no I/O. Pass data in as arguments." }),
        ),
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
          message: "Don't read the clock in the engine. Pass `today` in as an argument.",
        },
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: "Don't read the clock in the engine. Pass `today` in as an argument.",
        },
        {
          selector: "CallExpression[callee.object.name='Math'][callee.property.name='random']",
          message: "The engine must be deterministic: same inputs, same outputs.",
        },
        {
          selector: "MemberExpression[object.name='process'][property.name='env']",
          message: "The engine has no configuration. Pass values in as arguments.",
        },
      ],
    },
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
