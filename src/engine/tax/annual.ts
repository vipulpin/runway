import { type Cents, floorAtZero, multiply } from "../money";
import { rulesFor } from "../rules";
import type { Province } from "../schema";
import { federalBasicTax, provincialBasicTax, provincialTax } from "./calc";

export interface AnnualInput {
  year: number;
  /** Province of residence on December 31. */
  province: Province;
  employmentIncome: Cents;
  /** What employers actually withheld during the year. */
  withheld: { incomeTax: Cents; cpp: Cents; ei: Cents };
  /** Eligible tuition paid in the year. */
  tuitionPaid: Cents;
  /** Unused tuition carried in from earlier years. */
  carryForward: { federal: Cents; provincial: Cents };
}

export interface AnnualResult {
  year: number;
  rulesYear: number;
  /** True when the year's own rules aren't published yet and later/earlier ones were used. */
  borrowedRules: boolean;
  province: Province;
  employmentIncome: Cents;
  taxableIncome: Cents;
  /** What you should have paid. */
  owed: { federal: Cents; provincial: Cents; cpp: Cents; ei: Cents };
  withheld: { incomeTax: Cents; cpp: Cents; ei: Cents };
  tuition: { paid: Cents; usedFederal: Cents; usedProvincial: Cents };
  carryForward: { federal: Cents; provincial: Cents };
  provincialDetail: { surtax: Cents; healthPremium: Cents; reduction: Cents };
  /** Positive = refund; negative = you may owe. */
  refund: Cents;
}

/**
 * Use tuition against basic tax at `rate`: claim only what's needed to bring tax to zero
 * (CRA requires this), and carry the rest forward.
 */
function applyTuition(basicTax: Cents, available: Cents, rate: number) {
  if (basicTax <= 0 || available <= 0) return { tax: basicTax, used: 0 };
  const needed = Math.ceil(basicTax / rate);
  const used = Math.min(available, needed);
  return { tax: floorAtZero(basicTax - multiply(used, rate)), used };
}

/**
 * The tax return estimate for one calendar year: what you actually owe on the year's real income,
 * compared with what employers withheld. Extra CPP/EI (from more than one employer, or from the
 * per-employer exemption) comes back too.
 */
export function annualTax(input: AnnualInput): AnnualResult {
  const { federal, province, rulesYear, borrowed } = rulesFor(input.year, input.province);
  const E = input.employmentIncome;

  const cppOwed = Math.min(
    federal.cpp.maxContribution,
    floorAtZero(
      multiply(Math.min(E, federal.cpp.ympe) - federal.cpp.basicExemption, federal.cpp.rate),
    ),
  );
  const eiOwed = Math.min(
    federal.ei.maxPremium,
    multiply(Math.min(E, federal.ei.maxInsurableEarnings), federal.ei.rate),
  );
  // The enhanced (first additional) CPP part is a deduction from income; the base part is a credit.
  const enhanced = multiply(cppOwed, federal.cpp.firstAdditionalRate / federal.cpp.rate);
  const cppBase = cppOwed - enhanced;
  const A = floorAtZero(E - enhanced);
  const credits = { cppBase, ei: eiOwed, employmentIncome: E };

  const fedAvailable = input.carryForward.federal + input.tuitionPaid;
  const fed = applyTuition(federalBasicTax(federal, A, credits), fedAvailable, federal.lowestRate);

  const provCurrent = province.tuitionCreditCurrentYear.value ? input.tuitionPaid : 0;
  const provAvailable = input.carryForward.provincial + provCurrent;
  const provBasic = applyTuition(
    provincialBasicTax(province, federal, A, credits),
    provAvailable,
    province.lowestRate,
  );
  const prov = provincialTax(province, provBasic.tax, A);

  const cppOver = floorAtZero(input.withheld.cpp - cppOwed);
  const eiOver = floorAtZero(input.withheld.ei - eiOwed);
  const refund = input.withheld.incomeTax - fed.tax - prov.total + cppOver + eiOver;

  return {
    year: input.year,
    rulesYear,
    borrowedRules: borrowed,
    province: input.province,
    employmentIncome: E,
    taxableIncome: A,
    owed: { federal: fed.tax, provincial: prov.total, cpp: cppOwed, ei: eiOwed },
    withheld: input.withheld,
    tuition: { paid: input.tuitionPaid, usedFederal: fed.used, usedProvincial: provBasic.used },
    carryForward: { federal: fedAvailable - fed.used, provincial: provAvailable - provBasic.used },
    provincialDetail: {
      surtax: prov.surtax,
      healthPremium: prov.healthPremium,
      reduction: prov.reduction,
    },
    refund,
  };
}
