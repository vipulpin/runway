# 04 — Design, UI and motion

Research and inspiration behind these rules: `10_UX_RESEARCH.md`.

## Feel
Simple, sleek and calm, like Linear or Copilot Money, built for students. The only question each screen
must answer first: **"Will my money last?"** Few words, numbers first, lots of space.

## Layout rules
- One primary action per screen. Secondary actions are quieter.
- Dashboard order: hero number → balance chart → term timeline → AI summary → Ask box → improve-accuracy cards.
- Forms: one column, labels above inputs, 5 or fewer fields visible at once; detail behind "More details".
- Typed numbers first: currency inputs accept "1200", "1,200", "$1,200", "1.2k"; show formatted value on blur.
  Steppers or sliders are optional helpers next to the input, never the only control.
- Every estimate shows a small "Estimate" badge with its source on hover/focus.
- Empty, loading and error states designed for every screen (no blank panels).

## Visual foundations (Tailwind tokens + CSS variables, light and dark)
| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `bg` | #F7F7F5 | #0B0D10 | page |
| `surface` | #FFFFFF | #14171C | cards, drawers |
| `ink` | #0F1115 | #ECEEF1 | main text |
| `muted` | #5B6472 | #9AA4B2 | secondary text |
| `brand` | #2449D8 | #7C9BFF | primary actions |
| `positive` | #0F7B4D | #4CC38A | safe balance, money in |
| `warning` | #A35A00 | #F0A84A | close to $0, aid warning |
| `negative` | #B42318 | #FF7A70 | below $0 |
Verify every pair meets WCAG AA and adjust. Colour is never the only signal.

- Type: Geist Sans; Geist Mono with tabular figures for all money. Scale 12/14/16/20/24/32/56 (hero).
- Spacing: 4-px grid; generous whitespace. Radius 14 px cards, 10 px inputs. Icons: Lucide.
- Elevation: one soft shadow. The app is light only (decided 2026-12-21).

## Screens
1. **Landing:** headline ("See if your money lasts through co-op."), live sample chart that animates in,
   one button "Build my plan — 1 minute".
2. **First run:** 5 inputs over 2–3 short screens with a progress bar, then the chart reveal.
3. **Dashboard** (order above).
4. **Term drawer:** essentials on top (pay, hours, city, length, rent), "More details" for role, company,
   bonus, pay frequency, lease, moving cost, status.
5. **Profile:** school, program, province, defaults, co-op history.
6. **Offers**, 7. **Tax & refund**, 8. **Savings**, 9. **Scenarios**, 10. **Settings & privacy**.
Responsive from 360 px to wide desktop. Command palette (⌘K / Ctrl+K) for power users: jump to a term,
add a scenario, toggle theme.

## Motion (Motion library, formerly Framer Motion)
Purpose: show cause and effect. Never decoration.
| Moment | Motion | Duration |
| --- | --- | --- |
| Hover / press | colour shift; press scale 0.98 | 100–150 ms |
| Drawer / dialog open | slide + fade, gentle spring | 200–300 ms |
| Chart first reveal | line draws left to right | ~600 ms, once |
| Chart update | line morphs to new values | 250–350 ms |
| Hero number change | count to new value | ≤ 400 ms |
| Lowest-month marker | subtle pulse once when it moves | 300 ms |
| Step transitions in first run | fade + 8 px slide | 200 ms |
| Improve-accuracy card completed | collapse + check mark | 250 ms |
Reduced motion (OS setting or in-app toggle): instant changes or short opacity fades only. Nothing loops
or autoplays. Shared layout animations for cards reordering (Motion `layout`).

## Copy style
Second person, short, numbers first: "You dip to $340 in March 2028." Jargon gets a "?" tooltip.
Errors say what happened and how to fix it.
