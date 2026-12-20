# 10 — UX research: attention, simplicity and inspiration

These findings drive the design rules in `04_DESIGN_SYSTEM.md`. Re-check links before quoting them publicly.

## What the research says about attention
| Finding | Source | What it means for us |
| --- | --- | --- |
| The "8-second attention span, shorter than a goldfish" stat is a myth with no traceable study behind it | WSJ / BBC, collected at https://internet.psych.wisc.edu/wp-content/uploads/532-Master/532-UnitPages/Unit-09/Goldfish_MythBusting.pdf | Don't design around a fake number. Design around how people actually triage pages |
| Users judge a page harshly in roughly the first 10 seconds; if it survives, they look around and may stay much longer | Nielsen Norman Group, https://www.nngroup.com/articles/how-long-do-users-stay-on-web-pages/ | The landing page must say what it does and show it working in under 10 seconds |
| People make rough judgments of visual appeal in as little as 50 ms; pages should display within about 1 second to feel free-flowing | Nielsen Norman Group, https://www.nngroup.com/alertbox/timeframes.html | Polish and speed matter at first glance. Target fast first paint |
| Users read only a fraction of the text on pages they visit | Nielsen Norman Group (same article) | Few words. Numbers first. No paragraphs on the main screens |
| The number of form fields hurts usability more than the number of steps; a checkout can work with as few as 6–8 fields | Baymard Institute, https://baymard.com/blog/checkout-flow-ux-research and https://baymard.com/blog/checkout-optimization-from-16-fields-to-8 | First-run setup asks for 5 or fewer things. Everything else is optional and comes later |
| Progressive profiling: ask for essentials first, collect more over time when users are engaged | Ping Identity, https://www.pingidentity.com/en/resources/blog/post/what-is-progressive-profiling.html | "Make it more accurate" prompts after the first chart, not before |
| Shorter time-to-value predicts retention | ProductLed, https://productled.com/time-to-value/ ; Plaid, https://plaid.com/blog/onboarding-without-compromises/ | The first chart appears within about 60 seconds of starting |
| A shorter onboarding raised completion but lowered later conversion in one test: the removed questions were moved later, not deleted | RevenueCat (Everlove), https://www.revenuecat.com/blog/growth/everlove-onboarding-experiment | Don't throw away detail. Defer it to the moment it improves the answer |
| Motion works best as subtle feedback; substantial screen changes such as a modal suit about 200–300 ms | Nielsen Norman Group, https://www.nngroup.com/articles/animation-purpose-ux/ and https://www.nngroup.com/articles/animation-duration/ | Fast, purposeful motion. No decorative animation |

## Inspiration: what similar apps do well
| App | What to borrow | Source |
| --- | --- | --- |
| Monarch Money | Value first: shows a visual dashboard before asking for commitment | https://screensdesign.com/showcase/monarch-budget-track-money |
| Copilot Money | Lets users add things manually before asking for anything sensitive, which builds trust; widely praised design (Apple Design Award finalist) | https://screensdesign.com/showcase/copilot-track-budget-money ; https://apps.apple.com/us/app/-/id1447330651 |
| Wealthsimple (what to avoid) | A review counted 18 data points before the product was usable | https://taplytics.com/blog/fintech-apps-masterclass |
| Linear, Stripe, Vercel (web) | Calm layouts, crisp type, fast and subtle motion, keyboard-first | Look at their sites directly |

## Rules we take from this
1. **10-second landing:** one-line promise + a live sample chart + one button.
2. **60-second first plan:** 5 or fewer inputs, then the chart. Everything else is "improve accuracy".
3. **Typed numbers first:** every amount is a typed input; sliders are optional helpers, never the only way.
4. **Smart defaults everywhere:** estimates are prefilled and labelled, so nothing blocks progress.
5. **One idea per screen:** the dashboard answers "will my money last?" before anything else.
6. **Motion = feedback:** 120–300 ms, purposeful, off when reduced motion is on.

## Validate it
Before launch, test with 5 co-op students from different schools: time them from landing to first chart
(target under 60 seconds), and note every place they hesitate. Record results in `docs/usability-log.md`.
