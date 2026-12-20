import { type Cents, floorAtZero, multiply, roundHalfAwayFromZero } from "../money";
import type { Bracket, FederalTaxRules, PhasedAmount, ProvincialTaxRules } from "./types";

/**
 * The building blocks shared by payroll withholding (T4127 option 1) and the annual "what you
 * actually owe" estimate. Names follow CRA's T4127 factors so the code can be checked against it.
 */

/** Tax before credits on income A: rate × A − constant for the bracket A falls in (T4127 table 8.1). */
export function bracketTax(brackets: readonly Bracket[], income: Cents): Cents {
  let bracket = brackets[0];
  for (const b of brackets) if (income >= b.threshold) bracket = b;
  if (!bracket) return 0;
  return floorAtZero(multiply(income, bracket.rate) - bracket.constant);
}

/** A phased basic personal amount (federal BPAF, Manitoba BPAMB) at net income `income`. */
export function phasedAmount(amount: PhasedAmount, income: Cents): Cents {
  if (income <= amount.phaseOutStart) return amount.max;
  if (income >= amount.phaseOutEnd) return amount.min;
  const share = (income - amount.phaseOutStart) / (amount.phaseOutEnd - amount.phaseOutStart);
  return roundHalfAwayFromZero(amount.max - share * (amount.max - amount.min));
}

export function provincialBasicAmount(
  province: ProvincialTaxRules,
  federal: FederalTaxRules,
  income: Cents,
): Cents {
  const bpa = province.basicPersonalAmount;
  if (bpa === "federal") return phasedAmount(federal.basicPersonalAmount, income);
  if (typeof bpa === "number") return bpa;
  return phasedAmount(bpa, income);
}

/** Contributions and premiums for the year that the CPP/EI tax credits are based on. */
export interface CreditBase {
  /** Base CPP contributions (the enhanced part is a deduction instead). */
  cppBase: Cents;
  ei: Cents;
  /** Employment income, for the Canada employment amount. */
  employmentIncome: Cents;
}

export interface TaxBreakdown {
  federal: Cents;
  provincial: Cents;
  /** Provincial parts, for "how we got this". */
  ontarioSurtax: Cents;
  ontarioHealthPremium: Cents;
  provincialReduction: Cents;
}

/**
 * Basic federal tax (T4127 T3) on taxable income A, with the given credits, before tuition.
 */
export function federalBasicTax(federal: FederalTaxRules, A: Cents, credits: CreditBase): Cents {
  const low = federal.lowestRate;
  const k1 = multiply(phasedAmount(federal.basicPersonalAmount, A), low);
  const k2 = multiply(
    Math.min(credits.cppBase, federal.cpp.maxBaseContribution) +
      Math.min(credits.ei, federal.ei.maxPremium),
    low,
  );
  const k4 = multiply(Math.min(credits.employmentIncome, federal.canadaEmploymentAmount), low);
  return floorAtZero(bracketTax(federal.brackets, A) - k1 - k2 - k4);
}

/** Basic provincial tax (T4127 T4) on taxable income A, before provincial tuition and add-ons. */
export function provincialBasicTax(
  province: ProvincialTaxRules,
  federal: FederalTaxRules,
  A: Cents,
  credits: CreditBase,
): Cents {
  const low = province.lowestRate;
  const k1p = multiply(provincialBasicAmount(province, federal, A), low);
  const k2p = multiply(
    Math.min(credits.cppBase, federal.cpp.maxBaseContribution) +
      Math.min(credits.ei, federal.ei.maxPremium),
    low,
  );
  const k4p = province.canadaEmploymentAmount
    ? multiply(Math.min(credits.employmentIncome, province.canadaEmploymentAmount), low)
    : 0;
  const k5p = province.albertaSupplementalCredit
    ? floorAtZero(
        multiply(
          k1p + k2p - province.albertaSupplementalCredit.threshold,
          province.albertaSupplementalCredit.rate,
        ),
      )
    : 0;
  return floorAtZero(bracketTax(province.brackets, A) - k1p - k2p - k4p - k5p);
}

/**
 * Provincial tax after add-ons and reductions (T4127 T2 = T4 + V1 + V2 − S), given basic tax T4
 * (already reduced by any provincial tuition credit) and taxable income A.
 */
export function provincialTax(province: ProvincialTaxRules, T4: Cents, A: Cents) {
  let surtax = 0;
  let healthPremium = 0;
  let reduction = 0;

  const on = province.ontario;
  if (on) {
    const { threshold1, rate1, threshold2, rate2 } = on.surtax;
    if (T4 > threshold1) surtax += multiply(T4 - threshold1, rate1);
    if (T4 > threshold2) surtax += multiply(T4 - threshold2, rate2);
    for (const tier of on.healthPremium) {
      if (A > tier.above)
        healthPremium = Math.min(tier.cap, tier.base + multiply(A - tier.above, tier.rate));
    }
    // Ontario tax reduction: lesser of (T4 + V1) and 2 × basic − (T4 + V1). Not applied to the premium.
    reduction = floorAtZero(Math.min(T4 + surtax, 2 * on.taxReductionBasic - (T4 + surtax)));
  }

  const bc = province.bcTaxReduction;
  if (bc) {
    const allowed =
      A <= bc.fullUntil
        ? bc.amount
        : A <= bc.zeroAfter
          ? bc.amount - multiply(A - bc.fullUntil, bc.rate)
          : 0;
    reduction = floorAtZero(Math.min(T4, allowed));
  }

  const total = floorAtZero(T4 + surtax + healthPremium - reduction);
  return { total, surtax, healthPremium, reduction };
}
