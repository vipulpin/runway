# 01 — Product spec

## The problem
Co-op students switch between study terms and work terms (usually 4 months, sometimes 8, 12 or 16) for
years. Normal budgeting apps assume the same paycheque every month, so they break in three ways:

1. **Lumpy income.** Months of pay, then months of tuition and rent with no pay.
2. **Hidden tax refunds.** Payroll withholding treats a short work term's pay rate as if it lasted all
   year, while tuition credits lower the tax actually owed. Students rarely know how big the refund is
   or when it lands.
3. **Student-aid side effects.** Co-op earnings can reduce provincial student aid (OSAP, StudentAidBC,
   Alberta Student Aid and others) for the next study term.

## Who it is for
Any co-op student in Canada, at any school, in any program. Primary persona: a first- or second-year
student starting their first co-op search, unsure how much they can spend on rent in another city.

## Simplicity contract (see 10_UX_RESEARCH.md)
- **Landing:** understood in 10 seconds. One promise, a live sample chart, one button.
- **First plan:** at most 5 inputs, about 60 seconds, then the balance chart appears.
- **Everything else is optional** and offered as "improve accuracy" cards ranked by how much they would
  change the answer (e.g., "Add your real pay for Spring 2027: could change your lowest balance by up to $2,400").
- **Never block on unknowns:** every field has a default, an estimate or a "skip".

## First-run inputs (the only required ones)
1. Province you study in (sets tax and student-aid rules; editable later).
2. School (searchable; "My school isn't listed" is fine) and program area (e.g., Business, Engineering, CS, Science, Arts).
3. Co-op sequence: pick a preset for your school/program, or tap a quick pattern builder (Study / Work per term).
4. Monthly rent (typed; prefilled from your city's average, labelled as an estimate).
5. Money you have now (typed).
Then: the chart.

## Profile (optional, saved in the browser; sync with sign-in in a later phase)
- Display name (optional), school, program, year of study, expected graduation term.
- Province of residence (note: tax generally depends on the province you live in on December 31; the
  engine tracks this per year).
- Default living costs, tuition per term, starting balance, refund timing preference.
- Co-op history: past work terms with real pay, so the plan uses real numbers instead of estimates.
- Theme and motion preferences.

## Work term details (all optional, defaults shown)
| Field | Input type | Default |
| --- | --- | --- |
| Role title | Text | — |
| Role category | Select (maps to an occupation code for Job Bank wage estimates) | From program area |
| Company | Text | — |
| City and province | Searchable select | Study city |
| Work mode | Onsite / hybrid / remote | Onsite |
| Term length | 4, 8, 12 or 16 months (custom allowed) | 4 months |
| Start month | Month picker | From sequence |
| Pay type | Hourly or salary toggle | Hourly |
| Pay amount | Typed number | School data → Job Bank estimate |
| Hours per week | Typed number | 37.5 |
| Pay frequency | Weekly / biweekly / semi-monthly / monthly | Biweekly |
| Signing bonus, relocation, housing stipend | Typed numbers | 0 |
| Vacation pay included? | Toggle | Yes |
| Rent in work city | Typed number | City average |
| Keeping your study-city lease? | Toggle + rent | No |
| Moving cost | Typed number | 0 |
| Status | Searching / offer received / accepted / completed | Searching |

## Study term details (all optional)
Tuition and fees (typed; default from Statistics Canada by province and field), rent, living costs,
part-time job income, scholarships and bursaries, student-aid amount.

## Features
- **F1 Landing + first-run flow** (simplicity contract above).
- **F2 Dashboard:** hero number (lowest balance and when), balance chart across the degree, term timeline,
  AI summary line, "Ask your plan" box, top 3 "improve accuracy" cards.
- **F3 Term editor:** compact drawer with the detail fields above; changes update the chart live.
- **F4 Pay estimates:** layered: your offer → your school's published co-op pay → Job Bank occupation
  wages for your region (low/median). Source and year always visible.
- **F5 Tax and refund:** withheld vs owed for each calendar year, federal + province, tuition credit and
  carry-forward, CPP/EI; refund estimate and expected month; step-by-step "how we got this".
- **F6 Offer comparer:** 2–3 offers side by side (pay, hours, city, rent, bonus, length); effect on
  take-home and graduation balance.
- **F7 Student-aid warning:** province-specific rules where known (Ontario first), general notice elsewhere.
- **F8 Savings split:** next-term buffer, emergency fund, TFSA, RRSP, FHSA (explained, not advice).
- **F9 Scenarios:** save and compare plans; what-if inputs.
- **F10 "Ask your plan"** (AI function calling) and **F11 plain-English summary** (AI + number checker).
- **F12 Import/export/reset**, print view, CSV export.
- **F13 Settings and privacy page.**
- **F14 Optional account (later):** sign in to sync the profile across devices.

## Success metrics
- Median time from landing to first chart under 60 seconds in usability tests.
- At least 4 of 5 test users from different schools can answer "can I afford this rent?" without help.
- No wrong number found by a finance-literate reviewer in the tax and cash-flow outputs.

## Out of scope for v1
Bank connections, real money movement, US students, native mobile apps.
