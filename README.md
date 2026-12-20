# Runway

**See if your money lasts through co-op.** Runway is a money planner for co-op students anywhere in
Canada. It plans cash flow across alternating study and work terms: tuition, rent, co-op pay, tax
withheld versus owed, refunds, provincial student aid and savings.

> Status: early development (Phase 0: project setup). Not tax or financial advice.

## How it stays honest
- All math happens in a pure, fully tested TypeScript engine (`src/engine/`). Money is integer cents.
- Every tax, benefit and student-aid figure is data with its jurisdiction, year, source and date checked.
- AI (Google Gemini, server-side only) only reads questions and words results. A number checker rejects
  any AI sentence with a number the engine didn't produce.
- Your plan stays in your browser.

## Run it locally
Requires Node.js (see `.nvmrc`) and Python 3.12.

```bash
npm install
npm run dev          # http://localhost:3000
npm run check        # lint + typecheck + unit tests + pytest
npm run test:e2e     # Playwright + axe accessibility tests
```

Python pipeline:

```bash
py -3.12 -m venv .venv
.venv/Scripts/activate            # macOS/Linux: source .venv/bin/activate
pip install -r data-pipeline/requirements-dev.txt
python data-pipeline/build_all.py --dry-run
```

## Docs
The full spec is in [`docs/`](docs/) (01 to 10). Accessibility results are logged in
[`docs/a11y-log.md`](docs/a11y-log.md).

## Licence
Code: [MIT](LICENSE). Data sources keep their own terms, listed in `data-pipeline/raw/manifest.json`.
