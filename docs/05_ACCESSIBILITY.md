# 05 — Accessibility (target: WCAG 2.2 AA)

Accessibility is part of the definition of done for every feature.

## Must-haves
- **Keyboard:** everything works with Tab, Shift+Tab, Enter, Space, arrows and Escape. Logical focus
  order. Visible focus ring (2 px, high contrast) on every interactive element. No keyboard traps.
  Drawers and dialogs trap focus while open and return it to the trigger when closed.
- **Skip link** to main content on every page.
- **Semantics:** one `h1` per page, ordered headings, landmarks (`header`, `nav`, `main`, `footer`),
  real buttons and links (no clickable divs).
- **Forms:** every input has a visible label; errors are announced, linked with `aria-describedby`,
  and explain how to fix. Currency inputs accept "1200", "1,200", "$1,200" and "1.2k", and announce the formatted value. The command palette is fully keyboard and screen-reader accessible.
- **Charts:** each chart has a one-sentence text summary, a "view as table" toggle with a proper
  data table, and keyboard-navigable points that announce month and balance.
- **Colour:** AA contrast for text (4.5:1) and UI parts (3:1) in light and dark mode. Never colour alone:
  below-$0 months also get an icon and the word "below $0"; chart lines differ by dash pattern too.
- **Motion:** respect `prefers-reduced-motion` plus an in-app toggle (see design doc).
- **Live updates:** AI answers and "plan updated" messages use `aria-live="polite"`; never steal focus.
- **Targets:** at least 24×24 px (aim for 44×44 on touch). Sliders always have a paired number input.
- **Zoom and reflow:** usable at 200% zoom and at 320 px width without horizontal scrolling
  (except the timeline, which must still be keyboard scrollable).
- **Language:** `lang="en-CA"`, plain words, tooltips for jargon, no time limits.

## Testing
- Automated: `eslint-plugin-jsx-a11y`; Playwright + `@axe-core/playwright` on every screen in light and
  dark mode; CI fails on any serious or critical axe violation.
- Manual checklist per phase: keyboard-only walkthrough, VoiceOver (macOS) or NVDA (Windows) pass of
  onboarding and dashboard, 200% zoom check, reduced-motion check.
- Record results in `docs/a11y-log.md` (create it in Phase 0).
