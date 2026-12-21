# Runway

**See if your money lasts through co-op.** Runway is a free money planner for co-op students anywhere
in Canada. Give it about five numbers and it shows your bank balance month by month across study and
work terms: tuition, rent, co-op pay, tax withheld versus owed, refunds, student aid and savings.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/plan-dark.png">
  <img src="docs/images/plan-light.png" alt="Runway's plan page: the lowest point in your balance, and a month-by-month chart across study and work terms">
</picture>

Estimates only. Not tax or financial advice.

## What it does
- **Setup in five steps:** your school and program (type any program name), your terms on a
  transit-line picker, where you live each school year (residence, off campus or at home), a cost
  sheet prefilled with tuition, fees, residence and meal plan, rent, groceries and books that you can
  keep or edit, and your co-op pay per hour.
- **Plan:** your balance month by month, the lowest point and when it happens, one card per term.
  Every term can be detailed later (role, hours, pay type, bonuses, rent, one-time costs), and
  anything you skip uses a labelled estimate.
- **Tax:** each year's refund or balance owing, where each work term's pay goes (tax, CPP, EI,
  take-home), and a timeline from the last paycheque to the April 30 deadline and the refund. Federal tax plus every province
  and territory except Quebec (clearly labelled until it is supported).
- **Savings:** a suggested order for money left after a work term (next terms, emergency fund, TFSA,
  FHSA, RRSP).
- **Student aid:** a warning when co-op pay may reduce Ontario (OSAP) aid in the next study term.
- **Ask your plan:** questions like "what if rent is $900?" answered in a sentence or two, with a
  list of what changed and a button to save it as a scenario.
- Works with a keyboard and screen reader, in light or dark, and with reduced motion
  (tested against WCAG 2.2 AA).

## How the AI is kept honest
The AI (Google Gemini) never does math. It does two small jobs: understand a question and put the
results into words.

1. **The engine does the math.** Every dollar amount comes from a pure TypeScript engine in
   [`src/engine/`](src/engine/), with hundreds of unit tests. Money is stored as integer cents, so
   there are no rounding surprises.
2. **The AI picks a tool, the engine runs it.** For "what if rent is $900?", the model can only
   call a fixed tool such as `run_rent_scenario` with arguments. The arguments are checked against a
   schema, and the engine runs the scenario. The model sees the results already formatted.
3. **Every number is checked.** Before an answer is shown, a number checker
   ([`src/ai/number-checker.ts`](src/ai/number-checker.ts)) pulls every number out of it. If any number
   isn't in the engine's results or your question, the whole answer is thrown away and replaced with
   a plain sentence written from the results.
4. **The minimum is sent.** Job titles, company names and the names of one-time items are removed
   before anything leaves the browser, and again on the server. The API key lives only on the
   server.
5. **It's labelled.** AI sentences carry a "Written by AI from your plan's numbers" label. The app
   works fully with AI turned off.

## Where the numbers come from
Every tax, benefit and student-aid figure lives as data in [`src/engine/rules/`](src/engine/rules/)
with its jurisdiction, tax year, source link and the date it was checked. Pay estimates come from Job
Bank, rent from Statistics Canada asking rents, and tuition and compulsory fees from Statistics
Canada. Residence and meal-plan costs come from schools' published housing fees. The data pipeline
in [`data-pipeline/`](data-pipeline/) downloads and cleans these into DuckDB and exports the app's
JSON. Sources and their licences are in [`docs/08_DATA_SOURCES.md`](docs/08_DATA_SOURCES.md).

The [analysis notebook](analysis/) compares co-op pay published by schools with Job Bank wages and
rent by city.

## Privacy
No accounts. Your plan is saved in your browser. Visit counts are anonymous (no cookies, no user
IDs), and plan details never go in page addresses. Details are on the in-app Privacy page
([`src/app/privacy/page.tsx`](src/app/privacy/page.tsx)).

## Run it locally
Requires Node.js (see `.nvmrc`) and Python 3.12.

```bash
npm install
npm run dev          # http://localhost:3000
npm run check        # lint + typecheck + unit tests + pytest
npm run test:e2e     # Playwright + axe accessibility tests
```

AI features are optional. To try them, copy `.env.example` to `.env.local` and add a free Gemini API
key from Google AI Studio. Without a key the app hides the summary and "Ask your plan".

Data pipeline and notebook:

```bash
py -3.12 -m venv .venv
.venv/Scripts/activate            # macOS/Linux: source .venv/bin/activate
pip install -r data-pipeline/requirements-dev.txt
python data-pipeline/build_all.py
pip install -r analysis/requirements.txt && jupyter lab analysis/
```

## Built with
Next.js, React, TypeScript, Tailwind CSS, Radix UI, Recharts, Motion, Zustand and Zod; Google Gemini
for words; Vitest, Playwright and axe-core for tests; Python, DuckDB and Jupyter for data.

## Docs
The full spec is in [`docs/`](docs/) (01 to 10). Accessibility results are logged in
[`docs/a11y-log.md`](docs/a11y-log.md).

## Licence
Code: [MIT](LICENSE). Data sources keep their own terms, listed in `data-pipeline/raw/manifest.json`.
