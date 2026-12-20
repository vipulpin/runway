# 08 — Data sources (verify each; record URL, date checked and licence/terms in raw/manifest.json)

Check each site's terms of use before downloading or redistributing. Prefer official downloads over scraping.

## Co-op pay by school (published by the schools)
**Status (checked 2026-12-20):** Waterloo's terms (https://uwaterloo.ca/copyright) allow linking for
non-commercial use, but say any other use of the information needs the maintainer's permission.
Laurier has no published terms page. Until a school gives written permission, its pay table loads
into the local warehouse (for the notebook) but is not exported into the app (`redistributable =
False` in `data-pipeline/sources/schools.py`). The app falls back to Job Bank wages.

- Waterloo, by program and work term: https://uwaterloo.ca/co-operative-education/about-co-op/co-op-earnings
- Waterloo, multi-year average earnings by faculty: https://uwaterloo.ca/performance-indicators/co-operative-education-0/average-earnings
- Laurier, weekly salary by program, industry and work term: https://wlu.ca/information-for/community-members/employers/co-op/salary-data.html
- SFU, by program and work term (one page per program), e.g. https://sfu.ca/hire/coop/co-op-programs/beedie/salary.html
- Carleton co-op salary survey: https://carleton.ca/employers/hire-co-op/i-hired-a-co-op-student/salary-survey/
- Toronto Metropolitan University (business co-op wage report, PDF): https://www.torontomu.ca/content/dam/tedrogersschool/business-career-hub/hub-insights/employer-reports-/special-editions/CoopWages-Fall2025.pdf
- UVic co-op salary estimates: https://uvic.ca/coop/hire-a-student/hiring-students/all-salaries/index.php
- Add more schools over time (one module per school in `data-pipeline/sources/`).

## National fallback for pay
- Job Bank wages by occupation (NOC) and region, open CSV files: https://open.canada.ca/data/en/dataset/adad580f-76b0-4502-bd05-20c125de9116
- Methodology (low wage ≈ 10th percentile, may reflect entry-level pay): https://www.jobbank.gc.ca/trend-analysis/search-wages/wage-methodology

## Rent
- CMHC Rental Market Survey data tables: https://www.cmhc-schl.gc.ca/en/professionals/housing-markets-data-and-research/housing-data/data-tables/rental-market/rental-market-report-data-tables
- CMHC percentile rents for all urban centres: https://www.cmhc-schl.gc.ca/en/professionals/housing-markets-data-and-research/housing-data/data-tables/rental-market/percentile-rents-urban-centres-pooled-small-centre-rental-market
- Statistics Canada asking rents from listings, table 46-10-0092-01 (closer to what a new renter pays).

## Tuition
- Statistics Canada table 37-10-0003-01, undergraduate tuition by field of study and province: https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3710000301

## Tax, benefits and student aid
- CRA, Students and income tax (P105): https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/p105/p105-students-income-tax.html
- CRA Payroll Deductions Formulas (T4127), current edition on canada.ca.
- Federal and provincial/territorial tax rates and credits, CPP and EI rates, TFSA/RRSP/FHSA limits: canada.ca.
- Revenu Québec for Quebec (later phase).
- Student aid by province, starting with Ontario: Laurier OSAP for co-op students
  https://students.wlu.ca/registration-and-finances/financial-aid/assets/resources/co-op-students.html
  and Waterloo https://uwaterloo.ca/the-centre/awards-and-financial-aid/osap-ontario-student-assistance-program/co-op-work-term-and-osap

## AI
- Gemini rate limits: https://ai.google.dev/gemini-api/docs/rate-limits · pricing/free tier: https://ai.google.dev/pricing

## Community data (analysis notebook only, credited, never the app's main data)
- UW CS Club class profile (co-op section): https://csclub.uwaterloo.ca/classprofile/2022/coop/
