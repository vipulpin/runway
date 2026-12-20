// Generated from CRA T4127 (2027) Chapter 8 tables. Alberta.
import type { RuleMeta } from "../meta";
import type { ProvincialTaxRules } from "../../tax/types";

export const meta: RuleMeta = {
  jurisdiction: "AB",
  taxYear: 2027,
  source:
    "https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4127-payroll-deductions-formulas/t4127-jan/t4127-jan-payroll-deductions-formulas-computer-programs.html",
  alsoSee: [
    "https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4127-jan/rtsncmtrshldcnstnt-01-27e.csv",
    "https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4127-jan/thrrtsmnts-01-27e.csv",
  ],
  checkedOn: "2026-12-20",
  status: "verified",
  note: "Figures copied by script from the T4127 Chapter 8 CSV tables and formula text.",
};

export const rules: ProvincialTaxRules = {
  meta,
  brackets: [
    { threshold: 0, rate: 0.08, constant: 0 },
    { threshold: 6_242_400, rate: 0.1, constant: 124_800 },
    { threshold: 15_734_400, rate: 0.12, constant: 439_500 },
    { threshold: 18_881_300, rate: 0.13, constant: 628_300 },
    { threshold: 25_175_000, rate: 0.14, constant: 880_100 },
    { threshold: 37_762_500, rate: 0.15, constant: 1_257_700 },
  ],
  lowestRate: 0.08,
  basicPersonalAmount: 2_322_500,
  albertaSupplementalCredit: { threshold: 499_392, rate: 0.25 },
  tuitionCreditCurrentYear: {
    value: false,
    status: "UNVERIFIED",
    source: "https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5009-s11/5009-s11-25e.txt",
    note: "2025 Schedule S11 only allows amounts carried forward from earlier years (current-year credit eliminated). TODO: confirm on the 2027 Schedule S11 once CRA publishes it.",
  },
  vacationPayRate: {
    value: 0.04,
    status: "UNVERIFIED",
    source:
      "https://www.canada.ca/en/employment-social-development/programs/employment-standards.html",
    note: "TODO: confirm the Alberta employment standards minimum vacation pay for employees with under one year of service.",
  },
};
