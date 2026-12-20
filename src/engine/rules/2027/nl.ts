// Generated from CRA T4127 (2027) Chapter 8 tables. Newfoundland and Labrador.
import type { RuleMeta } from "../meta";
import type { ProvincialTaxRules } from "../../tax/types";

export const meta: RuleMeta = {
  jurisdiction: "NL",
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
    { threshold: 0, rate: 0.087, constant: 0 },
    { threshold: 4_615_200, rate: 0.145, constant: 267_700 },
    { threshold: 9_230_300, rate: 0.158, constant: 387_700 },
    { threshold: 16_479_200, rate: 0.178, constant: 717_300 },
    { threshold: 23_071_000, rate: 0.198, constant: 1_178_700 },
    { threshold: 29_473_400, rate: 0.208, constant: 1_473_400 },
    { threshold: 58_946_900, rate: 0.213, constant: 1_768_100 },
    { threshold: 117_893_800, rate: 0.218, constant: 2_357_600 },
  ],
  lowestRate: 0.087,
  basicPersonalAmount: 1_549_500,
  tuitionCreditCurrentYear: {
    value: true,
    status: "UNVERIFIED",
    source: "https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5001-s11/5001-s11-25e.txt",
    note: "2025 Schedule S11 has a line for current-year tuition; credit at the lowest provincial rate. TODO: confirm on the 2027 Schedule S11 once CRA publishes it.",
  },
  vacationPayRate: {
    value: 0.04,
    status: "UNVERIFIED",
    source:
      "https://www.canada.ca/en/employment-social-development/programs/employment-standards.html",
    note: "TODO: confirm the Newfoundland and Labrador employment standards minimum vacation pay for employees with under one year of service.",
  },
};
