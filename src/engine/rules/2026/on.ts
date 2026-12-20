// Generated from CRA T4127 (2026) Chapter 8 tables. Ontario.
import type { RuleMeta } from "../meta";
import type { ProvincialTaxRules } from "../../tax/types";

export const meta: RuleMeta = {
  jurisdiction: "ON",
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
    { threshold: 0, rate: 0.0505, constant: 0 },
    { threshold: 5_389_100, rate: 0.0915, constant: 221_000 },
    { threshold: 10_778_500, rate: 0.1116, constant: 437_600 },
    { threshold: 15_000_000, rate: 0.1216, constant: 587_600 },
    { threshold: 22_000_000, rate: 0.1316, constant: 807_600 },
  ],
  lowestRate: 0.0505,
  basicPersonalAmount: 1_298_900,
  ontario: {
    surtax: { threshold1: 581_800, rate1: 0.2, threshold2: 744_600, rate2: 0.36 },
    taxReductionBasic: 30_000,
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
    note: "2025 Schedule S11 only allows amounts carried forward from earlier years (current-year credit eliminated). TODO: confirm on the 2026 Schedule S11 once CRA publishes it.",
  },
  vacationPayRate: {
    value: 0.04,
    status: "UNVERIFIED",
    source:
      "https://www.canada.ca/en/employment-social-development/programs/employment-standards.html",
    note: "TODO: confirm the Ontario employment standards minimum vacation pay for employees with under one year of service.",
  },
};
