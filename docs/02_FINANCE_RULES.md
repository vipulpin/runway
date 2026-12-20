# 02 — Finance rules and how the engine calculates

Every figure that changes by year or jurisdiction lives in `src/engine/rules/<year>/<jurisdiction>.ts`
with `jurisdiction`, `taxYear`, `source`, `checkedOn`. **Do not trust any figure from memory, including
examples in this document. Verify against the official source first.**

## Cash flow
- Time unit: calendar month. Terms can be 4, 8, 12 or 16 months (or custom) and may span calendar years.
- Study term: tuition and fees charged in the first month (configurable split); rent and living costs monthly;
  part-time income, scholarships and student aid added when received.
- Work term: gross pay from hourly × hours (or salary prorated) by pay frequency; signing bonus and
  relocation on the first pay; withholding (income tax, CPP, EI) per pay period.
- Double rent when "keeping my study-city lease" is on.
- Refund (or balance owing) added in the user's chosen month of the following year (default: May).

## Tax: withheld versus owed
- **Jurisdictions:** federal + the province/territory of residence for that tax year (generally the province
  you lived in on December 31). Support all provinces and territories; Quebec last, labelled until then.
- **Withheld:** CRA's Payroll Deductions Formulas (T4127), which annualize each pay period's earnings.
  For Quebec, Revenu Québec has its own formulas (later).
- **Owed:** annual employment income → federal and provincial tax by bracket → minus non-refundable credits
  (basic personal amounts, CPP/EI credits, Canada employment amount, tuition) → floor at 0.
- **Tuition credit:** federal tuition credit with carry-forward balance tracked across years. Provincial
  tuition credits differ (some provinces have ended theirs): store per province, per year.
- **Refund = withheld − owed**, plus any CPP/EI over-contribution. Negative = "may owe".
- Handle: no work income, one work term, two work terms in a year, a term spanning years, moving provinces.

## Student aid (provincial)
- Store rules per province: whether co-op income must be reported and any threshold. Ontario example:
  Laurier's OSAP page lists a per-term amount ($5,600) above which co-op earnings must be reported. Verify
  each province's official source before adding it.
- v1 warns and links; it does not estimate the aid reduction.

## Savings
- TFSA annual limit and carry-forward; RRSP room from previous year's earned income up to a maximum;
  FHSA annual and lifetime limits. All stored per year with sources.
- Default split order (editable): next study term shortfall → emergency fund → TFSA → RRSP/FHSA, each with a
  one-line reason. Never phrased as personal advice.

## Hand-worked test cases (Phase 2, Vipul checks the expected values)
1. Ontario, one 4-month term, $18,000 gross, $6,500 tuition that year.
2. BC, two 4-month terms in one year, $40,000 gross total.
3. Alberta, 8-month term spanning two calendar years.
4. No work income, tuition only (refund 0, carry-forward grows).
5. Moves from Ontario to BC for a fall term and is still there on December 31.

## Money
Integer cents everywhere. Display whole dollars in charts, cents in detailed breakdowns.
