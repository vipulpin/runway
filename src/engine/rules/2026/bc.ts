// Generated from CRA T4127 (2026) Chapter 8 tables. British Columbia.
import type { RuleMeta } from "../meta";
import type { ProvincialTaxRules } from "../../tax/types";

export const meta: RuleMeta = {
  jurisdiction: "BC",
  taxYear: 2026,
  source:
    "https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/payroll-deductions-t4127-payroll-deductions-formulas/t4127-jan-122nd-edition-effective-january-1-2026/t4127-jan-payroll-deductions-formulas-computer-programs.html",
  alsoSee: [
    "https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4127-jan/rtsncmtrshldcnstnt-01-26e.csv",
    "https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4127-jan/thrrtsmnts-01-26e.csv",
  ],
  checkedOn: "2026-12-20",
  status: "UNVERIFIED",
  note: "Figures from the January 2026 (122nd) edition CSV tables, as updated May 2026. TODO: compare with the July 2026 (123rd) edition for mid-year changes.",
};

export const rules: ProvincialTaxRules = {
  meta,
  brackets: [
    { threshold: 0, rate: 0.0506, constant: 0 },
    { threshold: 5_036_300, rate: 0.077, constant: 133_000 },
    { threshold: 10_072_800, rate: 0.105, constant: 415_000 },
    { threshold: 11_564_800, rate: 0.1229, constant: 622_000 },
    { threshold: 14_043_000, rate: 0.147, constant: 960_400 },
    { threshold: 19_040_500, rate: 0.168, constant: 1_360_300 },
    { threshold: 26_554_500, rate: 0.205, constant: 2_342_800 },
  ],
  lowestRate: 0.0506,
  basicPersonalAmount: 1_321_600,
  bcTaxReduction: { amount: 57_500, fullUntil: 2_557_000, zeroAfter: 4_172_200, rate: 0.0356 },
  tuitionCreditCurrentYear: {
    value: true,
    status: "UNVERIFIED",
    source: "https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5010-s11/5010-s11-25e.txt",
    note: "2025 Schedule S11 has a line for current-year tuition; credit at the lowest provincial rate. TODO: confirm on the 2026 Schedule S11 once CRA publishes it.",
  },
  vacationPayRate: {
    value: 0.04,
    status: "UNVERIFIED",
    source:
      "https://www.canada.ca/en/employment-social-development/programs/employment-standards.html",
    note: "TODO: confirm the British Columbia employment standards minimum vacation pay for employees with under one year of service.",
  },
};
