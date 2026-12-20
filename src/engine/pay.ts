import { type Cents, multiply, splitEvenly, sum } from "./money";
import { addMonths, type YearMonth } from "./months";
import { PERIODS_PER_YEAR, type WorkTerm } from "./schema";

export interface PayMonth {
  month: YearMonth;
  /** Pay periods paid this month (a biweekly month can have 2 or 3). */
  periods: number;
  /** Gross regular pay this month. */
  gross: Cents;
}

export interface LumpSum {
  month: YearMonth;
  amount: Cents;
  kind: "bonus" | "relocation";
}

export interface TermPay {
  termId: string;
  periodsPerYear: number;
  weeks: number;
  /** Gross regular pay for the whole term, including vacation pay if it's paid on top. */
  grossTotal: Cents;
  /** Gross for each pay period, in order. Sums to grossTotal exactly. */
  periodGross: Cents[];
  months: PayMonth[];
  /** Paid with the first paycheque. */
  lumpSums: LumpSum[];
}

/** Default weeks worked: 4 months → 17, 8 → 35, 12 → 52, 16 → 69. */
export function defaultWeeks(lengthMonths: number): number {
  return Math.max(1, Math.round((lengthMonths * 52) / 12));
}

/**
 * Gross pay for a work term, split into pay periods and calendar months.
 *
 * Simplification (documented in the UI's "how this is calculated"): pay is counted in the month it
 * is earned, and pay periods are spread as evenly as possible across the term's months.
 *
 * @param vacationPayRate provincial vacation pay rate from the rules files (e.g. 0.04); only applied
 *   when the offer says vacation pay is NOT already included.
 */
export function workTermPay(term: WorkTerm, vacationPayRate = 0): TermPay {
  const weeks = term.weeksWorked ?? defaultWeeks(term.lengthMonths);
  const periodsPerYear = PERIODS_PER_YEAR[term.pay.frequency];

  const base =
    term.pay.type === "hourly"
      ? multiply(term.pay.amount, term.pay.hoursPerWeek * weeks)
      : multiply(term.pay.amount, weeks / 52);
  const vacation = term.vacationPayIncluded ? 0 : multiply(base, vacationPayRate);
  const grossTotal = base + vacation;

  const periods = Math.max(1, Math.round((weeks * periodsPerYear) / 52));
  const periodGross = splitEvenly(grossTotal, periods);

  // Spread periods across months: month i gets floor((i+1)P/L) - floor(iP/L) periods.
  const L = term.lengthMonths;
  const months: PayMonth[] = [];
  let next = 0;
  for (let i = 0; i < L; i++) {
    const count = Math.floor(((i + 1) * periods) / L) - Math.floor((i * periods) / L);
    months.push({
      month: addMonths(term.startMonth, i),
      periods: count,
      gross: sum(periodGross.slice(next, next + count)),
    });
    next += count;
  }

  const lumpSums: LumpSum[] = [];
  if (term.signingBonus > 0) {
    lumpSums.push({ month: term.startMonth, amount: term.signingBonus, kind: "bonus" });
  }
  if (term.relocation > 0) {
    lumpSums.push({ month: term.startMonth, amount: term.relocation, kind: "relocation" });
  }

  return { termId: term.id, periodsPerYear, weeks, grossTotal, periodGross, months, lumpSums };
}
