# Accessibility log

Target: WCAG 2.2 AA (see `05_ACCESSIBILITY.md`). One entry per phase. Automated results come from CI;
manual checks are done by a person and recorded here.

## Phase 0: setup (2026-12-20)

### Automated (all passing)
| Check | Coverage | Result |
| --- | --- | --- |
| axe-core (`tests/e2e/a11y.spec.ts`), tags wcag2a/aa, wcag21a/aa, wcag22aa, best-practice, **fail on any violation** | 10 pages × light + dark × desktop 1280 px + mobile 360 px, plus all pages with reduced motion emulated | 0 violations |
| Structure (`layout.spec.ts`) | One `h1`, banner/nav/main/contentinfo landmarks, `lang="en-CA"`, unique titles, real 404 status | Pass |
| Reflow (`layout.spec.ts`) | No horizontal scroll at 320 px on every page | Pass |
| Keyboard (`keyboard.spec.ts`) | Skip link is first Tab and moves focus to `<main>`; every header control reachable in order with a ≥2 px focus ring; `aria-current` on the current nav link; theme toggle works with Enter and Space and updates `aria-pressed`; settings radios work with arrow keys | Pass |
| Motion (`motion.spec.ts`) | Button transitions are 100–350 ms; instant with OS reduced motion; instant with in-app "Reduce motion", which persists across reloads | Pass |
| Lint | `eslint-plugin-jsx-a11y` strict rules | 0 errors |
| Self-test | Lowering the muted text colour to `#b8bcc2` makes axe fail with `color-contrast` (serious), so the scan isn't a no-op | Confirmed |

### Colour contrast (computed from the tokens in `src/app/globals.css`)
Every text token is ≥ 4.5:1 on `bg` and `surface` in both themes. Lowest: light `warning` on `bg`, 4.87:1.
`border-strong` (input outlines) is ≥ 3:1 (light `#80878f`: 3.39 on bg; dark `#6b7480`: 3.79 on surface).
Text on brand buttons: white in light mode (6.95:1); near-black in dark mode (7.4:1). White on the dark-mode
brand colour would be only 2.63:1, so it is never used.

### Manual checks
| Check | Who | Result |
| --- | --- | --- |
| Keyboard-only walkthrough of every page | Automated (`keyboard.spec.ts`, above) | Pass |
| NVDA (Windows) pass: home, settings (both radio groups, theme toggle) | Vipul | **To do** |
| 200% browser zoom on home and settings | Vipul | **To do** |
| Windows "Show animations" off → app has no motion | Vipul | **To do** |

### Known gaps to revisit
- ~~On phones, the nav wraps onto two rows.~~ Fixed in Phase 8 with a Menu button.

## Phases 8–10: polish and launch (2026-12-20)

### Automated (all passing)
| Check | Coverage | Result |
| --- | --- | --- |
| axe-core, same tags and rules as Phase 0 | Every page in `src/lib/routes.ts` (now including `/privacy`) × light + dark × desktop + mobile | 0 violations |
| Mobile menu (`navigation.spec.ts`) | Opens with a button that reports `aria-expanded`; links work; Escape closes it and returns focus | Pass |
| Command palette (`navigation.spec.ts`) | Ctrl+K opens it; arrow keys and Enter pick a result; Escape closes; empty results are announced | Pass |
| Count-up hero number (`navigation.spec.ts`) | Screen readers get the final value at once; with reduced motion the visible number is instant | Pass |
| Lighthouse 12.8, local production build | `/`, `/start`, `/plan`, `/tax`, `/offers`, `/privacy` | Accessibility 100 on all, mobile and desktop. Best practices 100. SEO 100 |

### Lighthouse performance
Desktop preset: 100 on `/`, 99 on `/plan`. The mobile preset (simulated slow 4G and a 4× slower CPU,
run on a laptop) scores 71 on `/` and 81–94 on the other pages. Observed first and largest paint on
`/` are both 270 ms; the simulated score is held back by about 750 ms of script work, mostly React
hydrating the example chart. Real-device numbers will come from Vercel Speed Insights after launch.
Ideas if they're low: load the home page's example chart only when it scrolls into view, and load
the command palette only when it opens.

### Manual checks
| Check | Who | Result |
| --- | --- | --- |
| NVDA pass: first run, plan page (chart table, term drawer), Ask your plan, command palette | Vipul | **To do** |
| 200% and 400% zoom on plan, profile and tax | Vipul | **To do** |
| Windows "Show animations" off, then the in-app Reduce motion switch: no count-up, no pulse, no card animation | Vipul | **To do** |
