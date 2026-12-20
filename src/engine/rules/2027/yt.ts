// Generated from CRA T4127 (2027) Chapter 8 tables. Yukon.
import type { RuleMeta } from "../meta";
import type { ProvincialTaxRules } from "../../tax/types";

export const meta: RuleMeta = {
  jurisdiction: "YT",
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
    { threshold: 0, rate: 0.064, constant: 0 },
    { threshold: 6_004_400, rate: 0.09, constant: 156_100 },
    { threshold: 12_008_800, rate: 0.109, constant: 384_300 },
    { threshold: 18_615_700, rate: 0.128, constant: 738_000 },
    { threshold: 50_000_000, rate: 0.15, constant: 1_838_000 },
  ],
  lowestRate: 0.064,
  basicPersonalAmount: "federal",
  canadaEmploymentAmount: 154_000,
  tuitionCreditCurrentYear: {
    value: true,
    status: "UNVERIFIED",
    source: "https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5011-s11/5011-s11-25e.txt",
    note: "2025 Schedule S11 has a line for current-year tuition; credit at the lowest provincial rate. TODO: confirm on the 2027 Schedule S11 once CRA publishes it.",
  },
  vacationPayRate: {
    value: 0.04,
    status: "UNVERIFIED",
    source:
      "https://www.canada.ca/en/employment-social-development/programs/employment-standards.html",
    note: "TODO: confirm the Yukon employment standards minimum vacation pay for employees with under one year of service.",
  },
};
