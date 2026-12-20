// Generated from CRA T4127 (2027) Chapter 8 tables. Ontario.
import type { RuleMeta } from "../meta";
import type { ProvincialTaxRules } from "../../tax/types";

export const meta: RuleMeta = {
  jurisdiction: "ON",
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
    { threshold: 0, rate: 0.0505, constant: 0 },
    { threshold: 5_502_300, rate: 0.0915, constant: 225_600 },
    { threshold: 11_004_900, rate: 0.1116, constant: 446_800 },
    { threshold: 15_000_000, rate: 0.1216, constant: 596_800 },
    { threshold: 22_000_000, rate: 0.1316, constant: 816_800 },
  ],
  lowestRate: 0.0505,
  basicPersonalAmount: 1_326_100,
  ontario: {
    surtax: { threshold1: 594_000, rate1: 0.2, threshold2: 760_300, rate2: 0.36 },
    taxReductionBasic: 30_600,
    healthPremium: [
      { above: 2_000_000, base: 0, rate: 0.06, cap: 30_000 },
      { above: 3_600_000, base: 30_000, rate: 0.06, cap: 45_000 },
      { above: 4_800_000, base: 45_000, rate: 0.25, cap: 60_000 },
      { above: 7_200_000, base: 60_000, rate: 0.25, cap: 75_000 },
      { above: 20_000_000, base: 75_000, rate: 0.25, cap: 90_000 },
    ],
  },
  tuitionCreditCurrentYear: {
    value: false,
    status: "UNVERIFIED",
    source: "https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5006-s11/5006-s11-25e.txt",
    note: "2025 Schedule S11 only allows amounts carried forward from earlier years (current-year credit eliminated). TODO: confirm on the 2027 Schedule S11 once CRA publishes it.",
  },
  vacationPayRate: {
    value: 0.04,
    status: "UNVERIFIED",
    source:
      "https://www.canada.ca/en/employment-social-development/programs/employment-standards.html",
    note: "TODO: confirm the Ontario employment standards minimum vacation pay for employees with under one year of service.",
  },
};
