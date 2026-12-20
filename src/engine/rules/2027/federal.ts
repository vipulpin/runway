// Generated from CRA T4127 (2027) Chapter 8 tables. Edit by re-checking the source, not by hand-tuning.
import type { RuleMeta } from "../meta";
import type { FederalTaxRules } from "../../tax/types";

export const meta: RuleMeta = {
  jurisdiction: "CA",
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

export const rules: FederalTaxRules = {
  meta,
  brackets: [
    { threshold: 0, rate: 0.14, constant: 0 },
    { threshold: 6_004_400, rate: 0.205, constant: 390_300 },
    { threshold: 12_008_800, rate: 0.26, constant: 1_050_800 },
    { threshold: 18_615_700, rate: 0.29, constant: 1_609_200 },
    { threshold: 26_520_300, rate: 0.33, constant: 2_670_100 },
  ],
  lowestRate: 0.14,
  basicPersonalAmount: {
    max: 1_687_900,
    min: 1_521_400,
    phaseOutStart: 18_615_700,
    phaseOutEnd: 26_520_300,
  },
  canadaEmploymentAmount: 154_000,
  cpp: {
    ympe: 7_670_000,
    basicExemption: 350_000,
    rate: 0.0575,
    baseRate: 0.0475,
    firstAdditionalRate: 0.01,
    maxContribution: 420_900,
    maxBaseContribution: 347_700,
  },
  ei: { maxInsurableEarnings: 7_080_000, rate: 0.0164, maxPremium: 116_112 },
};
