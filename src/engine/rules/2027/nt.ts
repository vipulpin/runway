// Generated from CRA T4127 (2027) Chapter 8 tables. Northwest Territories.
import type { RuleMeta } from "../meta";
import type { ProvincialTaxRules } from "../../tax/types";

export const meta: RuleMeta = {
  jurisdiction: "NT",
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
    { threshold: 0, rate: 0.059, constant: 0 },
    { threshold: 5_438_100, rate: 0.086, constant: 146_800 },
    { threshold: 10_876_500, rate: 0.122, constant: 538_400 },
    { threshold: 17_682_700, rate: 0.1405, constant: 865_500 },
  ],
  lowestRate: 0.059,
  basicPersonalAmount: 1_867_200,
  tuitionCreditCurrentYear: {
    value: true,
    status: "UNVERIFIED",
    source: "https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5012-s11/5012-s11-25e.txt",
    note: "2025 Schedule S11 has a line for current-year tuition; credit at the lowest provincial rate. TODO: confirm on the 2027 Schedule S11 once CRA publishes it.",
  },
  vacationPayRate: {
    value: 0.04,
    status: "UNVERIFIED",
    source:
      "https://www.canada.ca/en/employment-social-development/programs/employment-standards.html",
    note: "TODO: confirm the Northwest Territories employment standards minimum vacation pay for employees with under one year of service.",
  },
};
