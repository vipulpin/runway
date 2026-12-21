# Runway

**See if your money lasts through co-op.** Runway is a free money planner for co-op students anywhere
in Canada. Answer five short steps and it plans every school year month by month: tuition, rent,
food, co-op pay after tax, OSAP grants and loans, tax refunds, and what you'll owe after school.

<a href="docs/demo.mp4"><img src="docs/images/demo-poster.jpg" alt="Watch the 1-minute demo: building a plan in five steps, then the year-by-year results" width="100%"></a>

**Try it:** [coopspender.vercel.app](https://coopspender.vercel.app) · Estimates only. Not tax or
financial advice.

## What it does
- **Setup in five steps, about a minute.**
  1. Your school and program. Type any program, including double degrees, majors and minors.
  2. Your terms on a transit-line picker: tap a term to switch it between school and work.
  3. Where you live each school year: residence, off campus or at home.
  4. A cost sheet already filled in with tuition, fees, residence and meal plan, rent, groceries and
     books, each labelled as an estimate. Keep or edit any line.
  5. Co-op pay per hour and hours a week, with a live "about $X a month after tax" preview. Then
     OSAP grants and loans per term, if you have them, and the money you have now.
- **Your plan, year by year.** Pick a year to see:
  - money in, money out, your balance on Dec 31, and what you owe the government in student loans;
  - where the money comes from (co-op pay after tax, grants, loans, refunds) and where it goes
    (tuition, rent, food, books);
  - a bar for every month. Tap one to see that month's money in and out. Every chart has a table
    view.
- **Your terms.** One card per term, showing pay per hour, hours a week and take-home pay a month.
  Open a term to change its tuition, rent, pay, role, bonuses or one-time costs. Anything you skip
  uses a labelled estimate.
- **OSAP, what you get and what you owe.** Grants you keep, loans you pay back, and the timeline
  after school: when school ends, the six-month grace period and your first payment. It shows an
  estimated monthly payment, interest included, plus a short list of the things that catch co-op
  students out.
- **Tax.** Each year's refund or balance owing, where each work term's pay goes (tax, CPP, EI,
  take-home), and a timeline from your last paycheque to the April 30 deadline and your refund. It
  covers federal tax and every province and territory except Quebec, which is labelled until it's
  supported.
- **Savings.** A suggested order for money left after a work term: next terms, an emergency fund,
  then a TFSA, FHSA or RRSP.
- **Ask your plan.** Questions like "what if my spring rent is $1,200?" get an answer in a sentence or
  two, a list of what changed, and a button to save it as a scenario to compare.
- **Made for everyone.** Works with only a keyboard (press Ctrl+K to jump anywhere), with a screen
  reader, and with reduced motion. Tested against WCAG 2.2 AA.

## How the AI is kept honest
The AI (Google Gemini) never does math. It has two small jobs: understanding a question and putting
the results into words.

1. **The engine does the math.** Every dollar amount comes from a pure TypeScript engine in
   [`src/engine/`](src/engine/), with about 500 unit tests. Money is stored as integer cents, so
   there are no rounding surprises.
2. **The AI picks a tool, the engine runs it.** For "what if rent is $900?", the model can only call
   a fixed tool such as `run_rent_scenario` with arguments. The arguments are checked against a
   schema, and the engine runs the scenario. The model only sees the results, already formatted.
3. **Every number is checked.** Before an answer is shown, a number checker
   ([`src/ai/number-checker.ts`](src/ai/number-checker.ts)) pulls every number out of it. If any
   number isn't in the engine's results or your question, the whole answer is thrown away and
   replaced with a plain sentence written from the results.
4. **The minimum is sent.** Job titles, company names and the names of one-time items are removed
   before anything leaves the browser, and again on the server. The API key lives only on the
   server.
5. **It's labelled, and optional.** AI sentences carry a "Written by AI from your plan's numbers"
   label. If one free Gemini model is busy, the app tries the next. The app works fully with AI
   turned off.

## Where the numbers come from
Every tax, benefit and student-aid figure lives as data in [`src/engine/rules/`](src/engine/rules/),
with its jurisdiction, tax year, source link and the date it was checked. Figures that couldn't be
confirmed are marked as unverified and shown as estimates.

- **Pay:** Job Bank wages.
- **Rent:** Statistics Canada asking rents.
- **Tuition and fees:** Statistics Canada tuition and compulsory fees.
- **Residence and meal plans:** schools' published housing fees.
- **OSAP repayment:** ontario.ca, plus the Bank of Canada prime rate.

The data pipeline in [`data-pipeline/`](data-pipeline/) downloads and cleans these into DuckDB and
exports the app's JSON. Sources and their licences are in
[`docs/08_DATA_SOURCES.md`](docs/08_DATA_SOURCES.md). The [analysis notebook](analysis/) compares
co-op pay published by schools with Job Bank wages and rent by city.

## Privacy
There are no accounts. Your plan is saved in your browser. Visit counts are anonymous (no cookies,
no user IDs), and plan details never go in page addresses. Details are on the in-app Privacy page
([`src/app/privacy/page.tsx`](src/app/privacy/page.tsx)).

## Run it locally
Requires Node.js (see `.nvmrc`) and Python 3.12.

```bash
npm install
npm run dev          # http://localhost:3000
npm run check        # lint + typecheck + unit tests + pytest
npm run test:e2e     # Playwright + axe accessibility tests
npm run demo         # records the demo video to demo/out/ (needs ffmpeg)
```

AI features are optional. To try them, copy `.env.example` to `.env.local` and add a free Gemini API
key from Google AI Studio. Without a key, the app hides the summary and "Ask your plan".

The demo in [`demo/`](demo/) is recorded from the real app with Playwright. A made-up 2nd-year
Computer Science student at Waterloo fills in the five steps, and every number on screen is the
engine's.

Data pipeline and notebook:

```bash
py -3.12 -m venv .venv
.venv/Scripts/activate            # macOS/Linux: source .venv/bin/activate
pip install -r data-pipeline/requirements-dev.txt
python data-pipeline/build_all.py
pip install -r analysis/requirements.txt && jupyter lab analysis/
```

## Built with
- **App:** Next.js, React, TypeScript, Tailwind CSS, Radix UI, Motion, Zustand and Zod.
- **Words:** Google Gemini.
- **Tests:** Vitest, Playwright and axe-core.
- **Data:** Python, DuckDB and Jupyter.

## Docs
The full spec is in [`docs/`](docs/) (01 to 10). Accessibility results are logged in
[`docs/a11y-log.md`](docs/a11y-log.md).

## Licence
Code: [MIT](LICENSE). Data sources keep their own terms, listed in `data-pipeline/raw/manifest.json`.
