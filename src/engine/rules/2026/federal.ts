// Generated from CRA T4127 (2026) Chapter 8 tables. Edit by re-checking the source, not by hand-tuning.
import type { RuleMeta } from "../meta";
import type { FederalTaxRules } from "../../tax/types";

export const meta: RuleMeta = {
  jurisdiction: "CA",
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

export const rules: FederalTaxRules = {
  meta,
  brackets: [
    { threshold: 0, rate: 0.14, constant: 0 },
    { threshold: 5_852_300, rate: 0.205, constant: 380_400 },
    { threshold: 11_704_500, rate: 0.26, constant: 1_024_100 },
    { threshold: 18_144_000, rate: 0.29, constant: 1_568_500 },
    { threshold: 25_848_200, rate: 0.33, constant: 2_602_400 },
  ],
  lowestRate: 0.14,
  basicPersonalAmount: {
    max: 1_645_200,
    min: 1_482_900,
    phaseOutStart: 18_144_000,
    phaseOutEnd: 25_848_200,
  },
  canadaEmploymentAmount: 150_100,
  cpp: {
    ympe: 7_460_000,
    basicExemption: 350_000,
    rate: 0.0595,
    baseRate: 0.0495,
    firstAdditionalRate: 0.01,
    maxContribution: 423_045,
    maxBaseContribution: 351_945,
  },
  ei: { maxInsurableEarnings: 6_890_000, rate: 0.0163, maxPremium: 112_307 },
};
