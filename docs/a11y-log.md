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
- On phones, the nav wraps onto two rows. A proper collapsible menu comes in Phase 4 or 8.
