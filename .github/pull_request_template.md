## What changed

<!-- One or two sentences. Which phase from docs/07_ROADMAP.md? -->

## Demo note

<!-- What a reviewer should click or run to see it working. Screenshot or GIF if it's visual. -->

## Why (non-obvious decisions)

<!-- Anything a reader might ask "why did you do it this way?" about. -->

## Checklist
- [ ] `npm run lint`, `npm run typecheck`, `npm test` pass
- [ ] `python -m pytest data-pipeline` passes (if the pipeline changed)
- [ ] `npm run test:e2e` passes: axe clean in light and dark
- [ ] Every new dollar amount comes from `src/engine/`, in integer cents
- [ ] Any new tax, benefit or aid figure is in `src/engine/rules/` with source and date
- [ ] Keyboard-only check of anything new; `docs/a11y-log.md` updated if this ends a phase
- [ ] No secrets, names or emails added to code, logs or AI prompts
