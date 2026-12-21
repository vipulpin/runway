/**
 * Provincial student aid and co-op income (docs/02 "Student aid"). v1 warns and links; it does not
 * estimate how much aid changes. Add a province only after checking its official source.
 */
import type { Cents } from "../money";
import type { Province } from "../schema";
import type { RuleMeta } from "./meta";

export interface StudentAidRule {
  meta: RuleMeta;
  program: string;
  /** Income per study term above which the program counts it when working out aid. */
  perTermThreshold: Cents;
  /** Where the student can read the rule. */
  link: string;
}

export const STUDENT_AID: Partial<Record<Province, StudentAidRule>> = {
  ON: {
    meta: {
      jurisdiction: "ON",
      taxYear: 2022,
      source: "https://osap.gov.on.ca/dc/PRDR022650",
      alsoSee: [
        "https://uwaterloo.ca/the-centre/awards-and-financial-aid/osap-ontario-student-assistance-program/co-op-work-term-and-osap",
      ],
      checkedOn: "2026-12-20",
      status: "UNVERIFIED",
      note: "OSAP counts study-period income above $5,600 per term; schools say co-op earnings must be reported. TODO: the OSAP page found is for 2022-23. Confirm the current year's threshold on osap.gov.on.ca.",
    },
    program: "OSAP",
    perTermThreshold: 560_000,
    link: "https://osap.gov.on.ca/dc/PRDR022650",
  },
};

/**
 * Paying back OSAP loans (Ontario). Figures from ontario.ca "Pay back OSAP" (updated 2026-11-06):
 * "You have six months after you graduate or leave full-time studies before you need to start
 * repaying"; "You will be charged interest on the Ontario portion of your loan during your
 * six-month grace period. This interest will be added to your loan principal"; "Ontario interest
 * rate is calculated at prime rate plus 1%. Canada interest rate is 0 %"; "you have up to 9 1/2
 * years to repay it". Prime is the Bank of Canada series V80691311 on 2026-12-16.
 */
export const OSAP_REPAYMENT = {
  meta: {
    jurisdiction: "ON",
    taxYear: 2026,
    source: "https://www.ontario.ca/page/pay-back-osap",
    alsoSee: [
      "https://www.bankofcanada.ca/valet/observations/V80691311/json",
      "https://www.ontario.ca/page/after-you-apply-osap",
      "https://www.ontario.ca/page/maximum-amounts-aid",
    ],
    checkedOn: "2026-12-21",
    status: "verified",
    note: "Prime moves; the rate used is fixed on your first payment date.",
  } satisfies RuleMeta,
  graceMonths: 6,
  /** Months in the standard repayment period (9 1/2 years). */
  repaymentMonths: 114,
  canadaRatePercent: 0,
  primeRatePercent: 4.95,
  primeRateDate: "2026-12-16",
  ontarioSpreadPercent: 1,
  /** OSAP for Full-Time Students 2026-2027, single student, public school: weekly maximum. */
  weeklyMaximum2026: 53_000 as Cents,
  aidEstimatorUrl: "https://osap.gov.on.ca/AidEstimatorWeb/enterapp/enter.xhtml?lang=en",
  debtCalculatorUrl: "https://osap.gov.on.ca/AidEstimatorWeb/enterapp/debt_calculator.xhtml",
} as const;

/**
 * Share of an OSAP loan that is the Ontario (interest-bearing) part, when the student hasn't
 * typed the split from their OSAP notice. TODO UNVERIFIED: no official page states a split; 40% is
 * a common rule of thumb for integrated loans. Shown as an estimate.
 */
export const ONTARIO_LOAN_SHARE_DEFAULT = 0.4;
export const ONTARIO_LOAN_SHARE_VERIFIED = false;
