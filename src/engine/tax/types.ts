import type { Cents } from "../money";
import type { RuleMeta } from "../rules/meta";

/**
 * One row of CRA's T4127 Table 8.1: income above `threshold` is taxed at `rate`, and
 * `constant` (K or KP) makes "rate × income − constant" equal the progressive tax.
 */
export interface Bracket {
  threshold: Cents;
  rate: number;
  constant: Cents;
}

/** A basic personal amount that shrinks between two income levels (federal, Manitoba). */
export interface PhasedAmount {
  max: Cents;
  min: Cents;
  phaseOutStart: Cents;
  phaseOutEnd: Cents;
}

/** A rule that is still an estimate is marked so the UI can label it (see src/engine/README.md and docs/02). */
export interface SourcedValue<T> {
  value: T;
  status: "verified" | "UNVERIFIED";
  source: string;
  note?: string;
}

export interface FederalTaxRules {
  meta: RuleMeta;
  brackets: Bracket[];
  /** Rate used for non-refundable credits (basic personal amount, CPP/EI, tuition, CEA). */
  lowestRate: number;
  basicPersonalAmount: PhasedAmount;
  canadaEmploymentAmount: Cents;
  cpp: {
    ympe: Cents;
    basicExemption: Cents;
    /** Employee rate: base + first additional. */
    rate: number;
    baseRate: number;
    firstAdditionalRate: number;
    maxContribution: Cents;
    maxBaseContribution: Cents;
  };
  ei: {
    maxInsurableEarnings: Cents;
    rate: number;
    maxPremium: Cents;
  };
}

/** Ontario Health Premium tier: above `above`, premium = min(cap, base + rate × (income − above)). */
export interface HealthPremiumTier {
  above: Cents;
  base: Cents;
  rate: number;
  cap: Cents;
}

export interface ProvincialTaxRules {
  meta: RuleMeta;
  brackets: Bracket[];
  lowestRate: number;
  /** A fixed amount, a phased amount (Manitoba), or "federal" (Yukon mirrors the federal amount). */
  basicPersonalAmount: Cents | PhasedAmount | "federal";
  /** Yukon only: a Canada employment amount credit at the territorial lowest rate. */
  canadaEmploymentAmount?: Cents;
  ontario?: {
    surtax: { threshold1: Cents; rate1: number; threshold2: Cents; rate2: number };
    taxReductionBasic: Cents;
    healthPremium: HealthPremiumTier[];
  };
  bcTaxReduction?: { amount: Cents; fullUntil: Cents; zeroAfter: Cents; rate: number };
  /** Alberta supplemental credit (K5P): 25% of (K1P + K2P) above a threshold. */
  albertaSupplementalCredit?: { threshold: Cents; rate: number };
  /** Can tuition paid this year be claimed provincially (at the lowest provincial rate)? */
  tuitionCreditCurrentYear: SourcedValue<boolean>;
  /** Minimum vacation pay as a share of wages (employment standards), used when pay excludes it. */
  vacationPayRate: SourcedValue<number>;
}
