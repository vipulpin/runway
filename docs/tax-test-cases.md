# Tax test cases, worked by hand

These are the numbers the unit tests expect (`tests/unit/engine/tax-*.test.ts`). Each one was worked
out by hand from CRA's **T4127 Payroll Deductions Formulas, 127th edition (January 2027)**, so you can
check them line by line. Every rate and threshold used here is in `src/engine/rules/2027/`.

How to check a number: follow the steps below with a calculator, or put the same pay into CRA's
[Payroll Deductions Online Calculator (PDOC)](https://www.canada.ca/en/revenue-agency/services/e-services/digital-services-businesses/payroll-deductions-online-calculator.html)
for the payroll case. Small differences of a cent or two come from rounding and are fine. Anything
bigger is a bug, so please flag it.

Rounding: every multiplication is rounded to the nearest cent, halves away from zero.

## 2027 figures used

| Item | Value |
| --- | --- |
| Federal lowest rate | 14% (first $60,044) |
| Federal basic personal amount (BPAF) | $16,879 (phases down to $15,214 between $186,157 and $265,203) |
| Canada employment amount (CEA) | $1,540 |
| CPP | 5.75% of pay above $3,500 a year, up to $76,700. Maximum $4,209.00. Base part 4.75%, first additional (enhanced) part 1.00% |
| EI | 1.64% of pay up to $70,800. Maximum $1,161.12 |
| Ontario | 5.05% lowest rate, basic amount $13,261, tax reduction basic $306, surtax 20% over $5,940 and 36% over $7,603 |
| British Columbia | 5.60% lowest rate, basic amount $13,216, tax reduction $690 (full to $25,570, then minus 3.56% of income over that) |
| Alberta | 8% lowest rate, basic amount $23,225 |

---

## Case P1: one Ontario biweekly pay period of $2,000 (payroll)

Test: `tax-payroll.test.ts` › "matches a hand-worked Ontario biweekly period".
P = 26 pay periods a year, I = $2,000.00 this period.

1. **CPP**: the exemption per period is $3,500 ÷ 26 = $134.61 (CRA drops the fraction of a cent).
   ($2,000.00 − $134.61) × 5.75% = **$107.26**
2. **EI**: $2,000.00 × 1.64% = **$32.80**
3. **Enhanced CPP deduction (F5A)**: $107.26 × (1.00 ÷ 5.75) = $18.65
4. **Annual taxable income (A)**: 26 × ($2,000.00 − $18.65) = **$51,515.10**
5. **Credits base (annualised)**: base CPP = 26 × $107.26 × (4.75 ÷ 5.75) = $2,303.75. EI = 26 × $32.80 = $852.80.
6. **Federal (T3)**:
   - 14% × $51,515.10 = $7,212.11
   - minus K1 = 14% × $16,879 = $2,363.06
   - minus K2 = 14% × ($2,303.75 + $852.80) = $441.92
   - minus K4 = 14% × $1,540 = $215.60
   - = **$4,191.53**
7. **Ontario (T4)**:
   - 5.05% × $51,515.10 = $2,601.51
   - minus 5.05% × $13,261 = $669.68
   - minus 5.05% × $3,156.55 = $159.41
   - = **$1,772.42**
8. Ontario surtax: $0 (T4 is under $5,940). Ontario tax reduction: 2 × $306 − $1,772.42 is negative, so $0.
9. **Ontario Health Premium**: A is between $48,000 and $72,000, so $450 + 25% × ($51,515.10 − $48,000) = $1,328.78, capped at **$600**.
10. Annual tax = $4,191.53 + $1,772.42 + $600 = $6,563.95. This period: $6,563.95 ÷ 26 = **$252.46**

Expected per period: **income tax $252.46, CPP $107.26, EI $32.80.**

## Case A (docs/02 #1): Ontario, one 4-month term, $18,000 gross, $6,500 tuition

Test: `tax-annual.test.ts` › "case A", plus `tax-plan.test.ts` case 1.

1. CPP owed = ($18,000 − $3,500) × 5.75% = **$833.75**. EI owed = $18,000 × 1.64% = **$295.20**.
2. Enhanced CPP = $833.75 × 1/5.75 = $145.00, so taxable income = $18,000 − $145 = **$17,855.00**.
   Base CPP = $833.75 − $145 = $688.75.
3. Federal:
   - 14% × $17,855 = $2,499.70
   - minus 14% × $16,879 = $2,363.06
   - minus 14% × ($688.75 + $295.20) = $137.75
   - minus 14% × $1,540 = $215.60
   - The result is negative, so it's **$0**.
   - No tuition is needed, so all **$6,500 carries forward** federally.
4. Ontario:
   - 5.05% × $17,855 = $901.68
   - minus $669.68
   - minus 5.05% × $983.95 = $49.69
   - = $182.31
   - The Ontario reduction is the lesser of $182.31 and 2 × $306 − $182.31, so all $182.31 comes off. That leaves **$0**.
   - Health premium: $0 (income under $20,000).
   - Ontario has no current-year tuition credit, so nothing carries forward provincially.
5. Owed tax = $0. **Every dollar of income tax withheld comes back**, plus any CPP/EI that was
   over-withheld.

## Case B: Ontario, $40,000, $6,500 tuition carried in from earlier years

Test: `tax-annual.test.ts` › "case B".

1. CPP owed = ($40,000 − $3,500) × 5.75% = **$2,098.75**. EI owed = **$656.00**.
2. Enhanced CPP = $365.00, so taxable income = **$39,635.00**. Base CPP = $1,733.75.
3. Federal:
   - 14% × $39,635 = $5,548.90
   - minus $2,363.06
   - minus 14% × ($1,733.75 + $656) = $334.57
   - minus $215.60
   - = $2,635.67
   - Tuition: the full $6,500 is needed (less than $2,635.67 ÷ 14%), so the credit is 14% × $6,500 = $910.00.
   - Federal owed = **$1,725.67**. Carry-forward left: $0.
4. Ontario:
   - 5.05% × $39,635 = $2,001.57
   - minus $669.68
   - minus 5.05% × $2,389.75 = $120.68
   - = $1,211.21
   - Reduction: 2 × $306 − $1,211.21 is negative, so $0.
   - Health premium: $300 + 6% × ($39,635 − $36,000) = $518.10, capped at **$450**.
   - Ontario owed = $1,211.21 + $450 = **$1,661.21**.
5. Refund = income tax withheld − $1,725.67 − $1,661.21 (+ any extra CPP/EI).

## Case C (docs/02 #2): BC, two 4-month terms, $40,000 total, $6,500 tuition that year

Test: `tax-annual.test.ts` › "case C", plus `tax-plan.test.ts` case 2.

Federal is the same as case B: **$1,725.67**. BC lets you use the current year's tuition:

1. BC basic:
   - 5.6% × $39,635 = $2,219.56
   - minus 5.6% × $13,216 = $740.10
   - minus 5.6% × $2,389.75 = $133.83
   - = $1,345.63
2. BC tuition credit 5.6% × $6,500 = $364.00, which leaves $981.63.
3. BC tax reduction: $690 − 3.56% × ($39,635 − $25,570) = $690 − $500.71 = $189.29.
4. BC owed = $981.63 − $189.29 = **$792.34**.
5. CPP: each employer used its own $3,500 exemption, so roughly $100 too much CPP was taken off.
   It comes back in the refund.

## Case 3 (docs/02 #3): Alberta, an 8-month term from September to April

Test: `tax-plan.test.ts` case 3. The term is split by calendar year:

- September to December uses the **2026** rules.
- January to April uses the **2027** rules.
- CPP and EI start again on January 1. The employer starts a new year, so you pay CPP again even if
  you hit the maximum the year before.
- Each year gets its own return estimate. Refunds land in May 2027 and May 2028.

Alberta's own numbers at $39,635 taxable income (2027):

- 8% × $39,635 = $3,170.80
- minus 8% × $23,225 = $1,858.00
- minus 8% × $2,389.75 = $191.18
- = **$1,121.62**

The Alberta supplemental credit (K5P) is 25% of (K1P + K2P − $4,993.92). A student's K1P + K2P is at
most about $2,230, so K5P is $0. The unit test checks the formula with a lowered threshold.

## Case 4 (docs/02 #4): no work income, tuition only

Test: `tax-annual.test.ts` › "no income, tuition only", plus `tax-plan.test.ts` case 4.

- With no income there is no tax, so the refund is **$0**.
- All federal tuition carries forward: $9,000 after 2027 and $13,500 after 2028.
- Ontario: $0 carries forward, because there is no current-year credit.
- BC: the provincial amount carries forward too.

## Case 5 (docs/02 #5): moves from Ontario to BC for a fall term

Test: `tax-plan.test.ts` case 5. The plan sets the 2027 province of residence to BC (`residenceByYear`),
because the province you live in on **December 31** taxes the whole year.

- The BC employer withholds using BC rules either way.
- The return is BC tax, and BC's current-year tuition credit applies.
- Without the override, the return would use Ontario, the home province, and Ontario's lack of a
  current-year credit.

---

## Known simplifications (shown in the app's "how this is calculated")

- The income tax withheld uses the formula's annualised method (T4127 option 1). Real employers
  sometimes use the tables, which can differ by a few dollars.
- Pay periods are spread evenly across the term's months, and each period uses that month's year.
- The second additional CPP (CPP2, on pay above $76,700) is ignored. It's rare on a co-op term.
- The signing bonus is taxed with CRA's bonus method in the first month. Relocation is treated as a
  non-taxable reimbursement. A housing stipend is taxable pay.
- Only employment income, CPP, EI, the basic and employment credits, and tuition are on the return.
  The Canada Workers Benefit, GST/HST credit, Ontario Trillium Benefit, moving expenses and student
  loan interest aren't included yet.
- 2026 rules are from the January 2026 guide and are marked UNVERIFIED until compared with the July
  2026 edition. Years after 2027 reuse the 2027 rules and say so.
