// Generated from CRA T4127 (2026) Chapter 8 tables. Saskatchewan.
import type { RuleMeta } from "../meta";
import type { ProvincialTaxRules } from "../../tax/types";

export const meta: RuleMeta = {
  jurisdiction: "SK",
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
    { threshold: 0, rate: 0.105, constant: 0 },
    { threshold: 5_453_200, rate: 0.125, constant: 109_100 },
    { threshold: 15_580_500, rate: 0.145, constant: 420_700 },
  ],
  lowestRate: 0.105,
  basicPersonalAmount: 2_038_100,
  tuitionCreditCurrentYear: {
    value: false,
    status: "UNVERIFIED",
    source: "https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s11/5008-s11-25e.txt",
    note: "2025 Schedule S11 only allows amounts carried forward from earlier years (current-year credit eliminated). TODO: confirm on the 2026 Schedule S11 once CRA publishes it.",
  },
  vacationPayRate: {
    value: 0.0577,
    status: "UNVERIFIED",
    source:
      "https://www.canada.ca/en/employment-social-development/programs/employment-standards.html",
    note: "TODO: confirm the Saskatchewan employment standards minimum vacation pay for employees with under one year of service.",
  },
};
