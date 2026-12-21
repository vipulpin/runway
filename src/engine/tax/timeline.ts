import { type Cents, sum } from "../money";
import { yearMonth, yearOf, type YearMonth } from "../months";
import { TAX_DATES } from "../rules/tax-dates";
import type { Plan } from "../schema";
import type { PlanTax } from "./plan-tax";

/** A calendar date as "YYYY-MM-DD". */
export type IsoDate = string;

export interface WorkTermTaxSlice {
  termId: string;
  /** First and last month of the term that fall in this tax year. */
  from: YearMonth;
  to: YearMonth;
  pay: Cents;
  incomeTax: Cents;
  cpp: Cents;
  ei: Cents;
  takeHome: Cents;
  /** Whole-number percentages of pay; they add up to 100 when there is pay. */
  percent: { incomeTax: number; cpp: number; ei: number; takeHome: number };
}

export interface TaxYearTimeline {
  year: number;
  workTerms: WorkTermTaxSlice[];
  /** December 31: the tax year ends, and where you live that day sets the province. */
  yearEnds: IsoDate;
  /** Last day of February: employers' T4 slips are due. */
  slipsBy: IsoDate;
  /** Online filing usually opens in late February (an estimate until CRA confirms it). */
  filingOpens: YearMonth;
  /** April 30, or the next business day when it falls on a weekend. */
  deadline: IsoDate;
  /** Positive: a refund. Negative: a balance to pay by the deadline. */
  refund: Cents;
  /** The month the plan puts the refund or payment in. */
  planMonth: YearMonth;
}

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number): IsoDate => `${y}-${pad(m)}-${pad(d)}`;

/** Day of the week for a date, 0 = Sunday. Pure: no clock is read. */
function weekday(y: number, m: number, d: number): number {
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** A deadline on a Saturday or Sunday moves to Monday (CRA's next-business-day rule). */
export function nextBusinessDay(y: number, m: number, d: number): IsoDate {
  const day = weekday(y, m, d);
  const shift = day === 6 ? 2 : day === 0 ? 1 : 0;
  const date = new Date(Date.UTC(y, m - 1, d + shift));
  return iso(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

function lastDayOfFebruary(y: number): number {
  return new Date(Date.UTC(y, 2, 0)).getUTCDate();
}

/** Whole-number percentages that add up to 100 (largest remainder). */
function percentages(parts: Cents[], total: Cents): number[] {
  if (total <= 0) return parts.map(() => 0);
  const raw = parts.map((p) => (p * 100) / total);
  const floors = raw.map(Math.floor);
  let left = 100 - sum(floors);
  const order = raw
    .map((r, i) => ({ i, rest: r - Math.floor(r) }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    floors[i] = (floors[i] ?? 0) + 1;
    left -= 1;
  }
  return floors;
}

/**
 * The tax year as a timeline (docs/02): each work term's pay and what came off it, then the dates
 * that matter (year end, slips, filing opens, the April 30 deadline) and the refund or balance.
 */
export function taxTimeline(plan: Plan, tax: PlanTax, year: number): TaxYearTimeline | null {
  const annual = tax.years.find((y) => y.year === year);
  if (!annual) return null;
  const workTerms: WorkTermTaxSlice[] = [];
  for (const term of plan.terms) {
    if (term.kind !== "work") continue;
    const months = (tax.deductions[term.id] ?? []).filter((m) => yearOf(m.month) === year);
    if (months.length === 0) continue;
    const pay = sum(months.map((m) => m.taxablePay));
    const incomeTax = sum(months.map((m) => m.incomeTax));
    const cpp = sum(months.map((m) => m.cpp));
    const ei = sum(months.map((m) => m.ei));
    const takeHome = pay - incomeTax - cpp - ei;
    const [pTax = 0, pCpp = 0, pEi = 0, pHome = 0] = percentages(
      [incomeTax, cpp, ei, takeHome],
      pay,
    );
    workTerms.push({
      termId: term.id,
      from: months[0]!.month,
      to: months[months.length - 1]!.month,
      pay,
      incomeTax,
      cpp,
      ei,
      takeHome,
      percent: { incomeTax: pTax, cpp: pCpp, ei: pEi, takeHome: pHome },
    });
  }
  const next = year + 1;
  return {
    year,
    workTerms,
    yearEnds: iso(year, 12, 31),
    slipsBy: iso(next, TAX_DATES.slipsMonth, lastDayOfFebruary(next)),
    filingOpens: yearMonth(next, TAX_DATES.netfileOpensMonth),
    deadline: nextBusinessDay(next, TAX_DATES.filingDeadline.month, TAX_DATES.filingDeadline.day),
    refund: annual.refund,
    planMonth: yearMonth(next, plan.refundMonth),
  };
}
