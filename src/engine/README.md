# Engine

All of Runway's math lives here. The UI, the AI routes and the tests call into it; it calls nothing out.

## Rules (enforced by ESLint and by `tests/unit/engine-purity.test.ts`)
- **Pure functions only.** Same inputs → same outputs. No React, no Next, no store, no components.
- **No hidden inputs.** No `fetch`, `window`, `localStorage`, `process.env`, `Date.now()`, `new Date()`
  with no arguments, or `Math.random()`. If a function needs "today", it takes it as a parameter.
- **Money is integer cents** (`Cents = number`, always a whole number). Round only at display time.
- **Every tax, benefit and student-aid figure is data** in `rules/<year>/<jurisdiction>.ts`, exporting a
  `meta` object that passes `ruleMetaSchema` (`rules/meta.ts`): jurisdiction, tax year, source URL, date
  checked and status. File names: `federal.ts` for Canada-wide rules, otherwise the lowercase
  province/territory code (`on.ts`, `bc.ts`, ...). A figure that isn't verified yet is marked
  `status: "UNVERIFIED"` with a `note` containing a TODO, and the UI labels it as an estimate.
- **Every function has Vitest tests**, including edge cases: negative balances, zero income, 8- and
  12-month work terms, two work terms in one year, a move between provinces.
