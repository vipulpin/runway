# 06 — Tech architecture

## Stack and languages
| Layer | Choice | Language |
| --- | --- | --- |
| App | Next.js (App Router), strict mode | TypeScript |
| Styling | Tailwind CSS + shadcn/ui (Radix) | CSS / TypeScript |
| Motion | Motion (formerly Framer Motion) | TypeScript |
| Charts | Hand-built SVG and HTML bars with a table view (Recharts was dropped, decided 2026-12-21) | TypeScript |
| State | Zustand persisted to localStorage, versioned schema with migrations | TypeScript |
| Validation | Zod (inputs, saved plans, AI arguments) | TypeScript |
| Engine | Pure functions in `src/engine/` | TypeScript |
| AI | `@google/genai`, server routes only | TypeScript |
| Data pipeline | pandas + requests: downloads and cleans public data | Python |
| Data warehouse | DuckDB file built by the pipeline; transformations and checks as `.sql` files | SQL |
| Analysis | Jupyter notebook on co-op pay across schools vs Job Bank wages vs rent | Jupyter Notebook (Python) |
| Optional sync (later) | Supabase auth + Postgres with row-level security | SQL / TypeScript |
| Tests | Vitest (engine, checker), Playwright + axe (e2e, accessibility), pytest (pipeline) | TS / Python |
| CI / hosting | GitHub Actions; Vercel | YAML |

If the notebook's file size makes "Jupyter Notebook" dominate GitHub's language bar, add
`analysis/*.ipynb linguist-documentation` to `.gitattributes` (ask Vipul first).

## Folder structure
```
/
├─ README.md · .env.example · .gitattributes
├─ docs/
├─ data-pipeline/
│  ├─ build_all.py            # runs every step below
│  ├─ sources/                # one module per source: waterloo.py, laurier.py, sfu.py, carleton.py,
│  │                          #   tmu.py, uvic.py, jobbank.py, cmhc.py, statcan_rent.py, statcan_tuition.py
│  ├─ sql/                    # 01_staging.sql, 02_clean.sql, 03_marts.sql, checks.sql
│  ├─ raw/                    # downloaded files + manifest.json (url, date, licence)
│  ├─ warehouse.duckdb        # gitignored
│  └─ tests/
├─ analysis/
│  └─ coop_pay_vs_rent.ipynb
├─ src/
│  ├─ app/                    # /, /start, /plan, /profile, /offers, /tax, /savings, /scenarios, /settings
│  │  └─ api/ask, api/summary
│  ├─ engine/                 # cashflow, tax, aid, savings, scenarios, facts, estimates
│  │  └─ rules/<year>/<jurisdiction>.ts
│  ├─ ai/                     # tools.ts (+ Zod), prompts.ts, numberChecker.ts
│  ├─ components/ · store/ · lib/money.ts
│  └─ data/                   # exported JSON: school_pay.json, jobbank_wages.json, rent_by_city.json,
│                             #   tuition_by_province_field.json, sequences.json, schools.json
└─ tests/e2e/
```

## Pay estimate lookup (engine/estimates.ts)
1. User's offer → 2. their school's published pay for program + work-term number → 3. Job Bank wages for
the role category's occupation code in the work region (use the low wage as a conservative co-op estimate,
median as optimistic) → 4. provincial minimum wage floor. Return the value plus its source label.

## Data model (sketch)
```ts
type Cents = number;
interface Profile { name?: string; schoolId?: string; program: string; yearOfStudy?: number;
  provinceByYear: Record<number, Province>; defaults: {...}; preferences: {...} }
interface WorkTerm { kind: "work"; id: string; startMonth: string; lengthMonths: number;
  roleTitle?: string; roleCategory?: string; company?: string; city: string; province: Province;
  workMode: "onsite"|"hybrid"|"remote"; pay: { type: "hourly"|"salary"; amount: Cents;
  hoursPerWeek: number; frequency: "weekly"|"biweekly"|"semimonthly"|"monthly";
  source: "offer"|"school"|"jobbank"|"minimum" }; signingBonus?: Cents; relocation?: Cents;
  monthlyRent: Cents; keepStudyLease?: boolean; movingCost?: Cents;
  status: "searching"|"offer"|"accepted"|"completed" }
interface StudyTerm { kind: "study"; id: string; startMonth: string; lengthMonths: number;
  tuition: Cents; monthlyRent: Cents; monthlyLiving: Cents; partTimeIncome?: Cents;
  scholarships?: Cents; studentAid?: Cents }
interface Plan { schemaVersion: number; profile: Profile; startingBalance: Cents;
  terms: (WorkTerm|StudyTerm)[]; refundMonth: number }
```

## Reference
`reference/prototype_planner.py` shows the planner, function-calling flow and number checker in Python.
Use it for logic and flow only; rebuild properly in TypeScript.
