// Generated from CRA T4127 (2027) Chapter 8 tables. Prince Edward Island.
import type { RuleMeta } from "../meta";
import type { ProvincialTaxRules } from "../../tax/types";

export const meta: RuleMeta = {
  jurisdiction: "PE",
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
    { threshold: 0, rate: 0.095, constant: 0 },
    { threshold: 3_392_800, rate: 0.1347, constant: 134_700 },
    { threshold: 6_582_000, rate: 0.166, constant: 340_700 },
    { threshold: 10_689_000, rate: 0.1762, constant: 449_700 },
    { threshold: 14_252_000, rate: 0.19, constant: 646_400 },
    { threshold: 20_000_000, rate: 0.2, constant: 846_400 },
  ],
  lowestRate: 0.095,
  basicPersonalAmount: 1_500_000,
  tuitionCreditCurrentYear: {
    value: true,
    status: "UNVERIFIED",
    source: "https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5002-s11/5002-s11-25e.txt",
    note: "2025 Schedule S11 has a line for current-year tuition; credit at the lowest provincial rate. TODO: confirm on the 2027 Schedule S11 once CRA publishes it.",
  },
  vacationPayRate: {
    value: 0.04,
    status: "UNVERIFIED",
    source:
      "https://www.canada.ca/en/employment-social-development/programs/employment-standards.html",
    note: "TODO: confirm the Prince Edward Island employment standards minimum vacation pay for employees with under one year of service.",
  },
};
