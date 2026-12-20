// Generated from CRA T4127 (2026) Chapter 8 tables. Prince Edward Island.
import type { RuleMeta } from "../meta";
import type { ProvincialTaxRules } from "../../tax/types";

export const meta: RuleMeta = {
  jurisdiction: "PE",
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
    { threshold: 0, rate: 0.095, constant: 0 },
    { threshold: 3_392_800, rate: 0.1347, constant: 134_700 },
    { threshold: 6_582_000, rate: 0.166, constant: 340_700 },
    { threshold: 10_689_000, rate: 0.1762, constant: 449_700 },
    { threshold: 14_252_000, rate: 0.19, constant: 646_400 },
  ],
  lowestRate: 0.095,
  basicPersonalAmount: 1_500_000,
  tuitionCreditCurrentYear: {
    value: true,
    status: "UNVERIFIED",
    source: "https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5002-s11/5002-s11-25e.txt",
    note: "2025 Schedule S11 has a line for current-year tuition; credit at the lowest provincial rate. TODO: confirm on the 2026 Schedule S11 once CRA publishes it.",
  },
  vacationPayRate: {
    value: 0.04,
    status: "UNVERIFIED",
    source:
      "https://www.canada.ca/en/employment-social-development/programs/employment-standards.html",
    note: "TODO: confirm the Prince Edward Island employment standards minimum vacation pay for employees with under one year of service.",
  },
};
