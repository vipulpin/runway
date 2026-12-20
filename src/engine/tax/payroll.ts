import { type Cents, floorAtZero, multiply, roundHalfAwayFromZero, sum } from "../money";
import { type YearMonth, yearOf } from "../months";
import type { TermPay } from "../pay";
import { rulesFor } from "../rules";
import type { WorkTerm } from "../schema";
import { federalBasicTax, provincialBasicTax, provincialTax } from "./calc";

/** What one employer takes off one month's pay. All positive cents. */
export interface MonthDeductions {
  month: YearMonth;
  incomeTax: Cents;
  cpp: Cents;
  ei: Cents;
  /** Taxable employment income paid this month (regular pay, bonus, stipend). */
  taxablePay: Cents;
}

/**
 * Annual tax (federal + provincial) that CRA's option 1 formula computes for annualised income A,
 * where `periodCpp`/`periodEi` are the period's contributions annualised for the credits.
 */
function annualisedTax(
  year: number,
  term: WorkTerm,
  A: Cents,
  employmentIncome: Cents,
  cppBaseAnnual: Cents,
  eiAnnual: Cents,
): Cents {
  const { federal, province } = rulesFor(year, term.province);
  const credits = { cppBase: cppBaseAnnual, ei: eiAnnual, employmentIncome };
  const T1 = federalBasicTax(federal, A, credits);
  const T4 = provincialBasicTax(province, federal, A, credits);
  const T2 = provincialTax(province, T4, A).total;
  return T1 + T2;
}

/**
 * Payroll withholding for one work term, following CRA's T4127 option 1 for each pay period:
 * annualise the period's pay, compute the year's tax on it, and withhold 1/P of that.
 * This is why a 4-month term is over-withheld: the formula assumes you earn that rate all year.
 *
 * Simplifications (labelled in the UI): every pay period in a month uses that month's calendar year;
 * the second-tier CPP (only above ~$76,700 of earnings in a year) is ignored; the signing bonus uses
 * CRA's bonus method on top of the first month's annualised pay; relocation is treated as a
 * non-taxable reimbursement.
 */
export function termWithholding(term: WorkTerm, pay: TermPay): MonthDeductions[] {
  const P = pay.periodsPerYear;
  // Year-to-date per calendar year: each employer starts again on January 1.
  const ytd = new Map<number, { cpp: Cents; ei: Cents }>();
  const stipendPerPeriod = roundHalfAwayFromZero((term.housingStipendMonthly * 12) / P);

  let periodIndex = 0;
  return pay.months.map((payMonth, monthIndex) => {
    const year = yearOf(payMonth.month);
    const { federal } = rulesFor(year, term.province);
    const { cpp: cppRules, ei: eiRules } = federal;
    const totals = ytd.get(year) ?? { cpp: 0, ei: 0 };

    let incomeTax = 0;
    let cpp = 0;
    let ei = 0;
    const periodsThisMonth = pay.periodGross.slice(periodIndex, periodIndex + payMonth.periods);
    periodIndex += payMonth.periods;

    let annualA = 0;
    for (const gross of periodsThisMonth) {
      const I = gross + stipendPerPeriod;
      // CPP: rate × (pay − basic exemption per period), up to the year's maximum. The exemption is
      // the annual $3,500 ÷ P with the fraction of a cent dropped (T4127 chapter 6).
      const exemption = Math.floor(cppRules.basicExemption / P);
      const C = Math.min(
        cppRules.maxContribution - totals.cpp,
        floorAtZero(multiply(I - exemption, cppRules.rate)),
      );
      const E = Math.min(eiRules.maxPremium - totals.ei, multiply(I, eiRules.rate));
      totals.cpp += C;
      totals.ei += E;
      cpp += C;
      ei += E;

      // F5A: the first-additional ("enhanced") CPP part is deducted from income, not credited.
      const F5A = multiply(C, cppRules.firstAdditionalRate / cppRules.rate);
      const A = floorAtZero(P * (I - F5A));
      annualA = A;
      const annual = annualisedTax(
        year,
        term,
        A,
        P * I,
        Math.min(multiply(P * C, cppRules.baseRate / cppRules.rate), cppRules.maxBaseContribution),
        Math.min(P * E, eiRules.maxPremium),
      );
      incomeTax += roundHalfAwayFromZero(annual / P);
    }

    // Signing bonus in the first month: CRA's bonus method taxes it at the marginal rate on top of
    // the annualised regular pay. CPP and EI apply with no extra exemption.
    let bonus = 0;
    if (monthIndex === 0) {
      bonus = sum(pay.lumpSums.filter((l) => l.kind === "bonus").map((l) => l.amount));
      if (bonus > 0) {
        const C = Math.min(cppRules.maxContribution - totals.cpp, multiply(bonus, cppRules.rate));
        const E = Math.min(eiRules.maxPremium - totals.ei, multiply(bonus, eiRules.rate));
        totals.cpp += C;
        totals.ei += E;
        cpp += C;
        ei += E;
        const base = annualisedTax(year, term, annualA, annualA, 0, 0);
        const withBonus = annualisedTax(year, term, annualA + bonus, annualA + bonus, 0, 0);
        incomeTax += floorAtZero(withBonus - base);
      }
    }

    ytd.set(year, totals);
    return {
      month: payMonth.month,
      incomeTax,
      cpp,
      ei,
      // Same income the cash flow shows: regular pay, the monthly stipend and the bonus.
      taxablePay: payMonth.gross + term.housingStipendMonthly + bonus,
    };
  });
}
