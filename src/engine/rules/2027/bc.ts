// Generated from CRA T4127 (2027) Chapter 8 tables. British Columbia.
import type { RuleMeta } from "../meta";
import type { ProvincialTaxRules } from "../../tax/types";

export const meta: RuleMeta = {
  jurisdiction: "BC",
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
    { threshold: 0, rate: 0.056, constant: 0 },
    { threshold: 5_036_300, rate: 0.077, constant: 105_800 },
    { threshold: 10_072_800, rate: 0.105, constant: 387_800 },
    { threshold: 11_564_800, rate: 0.1229, constant: 594_800 },
    { threshold: 14_043_000, rate: 0.147, constant: 933_200 },
    { threshold: 19_040_500, rate: 0.168, constant: 1_333_100 },
    { threshold: 26_554_500, rate: 0.205, constant: 2_315_600 },
  ],
  lowestRate: 0.056,
  basicPersonalAmount: 1_321_600,
  bcTaxReduction: { amount: 69_000, fullUntil: 2_557_000, zeroAfter: 4_495_200, rate: 0.0356 },
  tuitionCreditCurrentYear: {
    value: true,
    status: "UNVERIFIED",
    source: "https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5010-s11/5010-s11-25e.txt",
    note: "2025 Schedule S11 has a line for current-year tuition; credit at the lowest provincial rate. TODO: confirm on the 2027 Schedule S11 once CRA publishes it.",
  },
  vacationPayRate: {
    value: 0.04,
    status: "UNVERIFIED",
    source:
      "https://www.canada.ca/en/employment-social-development/programs/employment-standards.html",
    note: "TODO: confirm the British Columbia employment standards minimum vacation pay for employees with under one year of service.",
  },
};
