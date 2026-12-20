// Generated from CRA T4127 (2026) Chapter 8 tables. Newfoundland and Labrador.
import type { RuleMeta } from "../meta";
import type { ProvincialTaxRules } from "../../tax/types";

export const meta: RuleMeta = {
  jurisdiction: "NL",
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
    { threshold: 0, rate: 0.087, constant: 0 },
    { threshold: 4_467_800, rate: 0.145, constant: 259_100 },
    { threshold: 8_935_400, rate: 0.158, constant: 375_300 },
    { threshold: 15_952_800, rate: 0.178, constant: 694_300 },
    { threshold: 22_334_000, rate: 0.198, constant: 1_141_000 },
    { threshold: 28_531_900, rate: 0.208, constant: 1_426_300 },
    { threshold: 57_063_800, rate: 0.213, constant: 1_711_700 },
    { threshold: 114_127_500, rate: 0.218, constant: 2_282_300 },
  ],
  lowestRate: 0.087,
  basicPersonalAmount: 1_118_800,
  tuitionCreditCurrentYear: {
    value: true,
    status: "UNVERIFIED",
    source: "https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5001-s11/5001-s11-25e.txt",
    note: "2025 Schedule S11 has a line for current-year tuition; credit at the lowest provincial rate. TODO: confirm on the 2026 Schedule S11 once CRA publishes it.",
  },
  vacationPayRate: {
    value: 0.04,
    status: "UNVERIFIED",
    source:
      "https://www.canada.ca/en/employment-social-development/programs/employment-standards.html",
    note: "TODO: confirm the Newfoundland and Labrador employment standards minimum vacation pay for employees with under one year of service.",
  },
};
