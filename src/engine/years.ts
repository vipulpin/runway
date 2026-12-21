import type { CashflowResult, MonthRow } from "./cashflow";
import { type Cents, sum } from "./money";
import { yearOf, type YearMonth } from "./months";

export interface YearSummary {
  year: number;
  months: MonthRow[];
  /** Balance before the year's first month in the plan. */
  startBalance: Cents;
  endBalance: Cents;
  moneyIn: Cents;
  moneyOut: Cents;
  lowest: { month: YearMonth; balance: Cents };
  studyMonths: number;
  workMonths: number;
}

/** The plan cut into calendar years, for the year-by-year view (docs/04). */
export function yearSummaries(cashflow: Pick<CashflowResult, "months">): YearSummary[] {
  const byYear = new Map<number, MonthRow[]>();
  for (const row of cashflow.months) {
    const year = yearOf(row.month);
    const rows = byYear.get(year) ?? [];
    rows.push(row);
    byYear.set(year, rows);
  }
  return [...byYear.entries()].map(([year, months]) => {
    const first = months[0]!;
    const last = months[months.length - 1]!;
    // Lowest month-end balance; ties go to the earliest month.
    let lowest = first;
    for (const row of months) if (row.balance < lowest.balance) lowest = row;
    return {
      year,
      months,
      startBalance: first.balance - first.net,
      endBalance: last.balance,
      moneyIn: sum(months.map((m) => m.moneyIn)),
      moneyOut: sum(months.map((m) => m.moneyOut)),
      lowest: { month: lowest.month, balance: lowest.balance },
      studyMonths: months.filter((m) => m.kind === "study").length,
      workMonths: months.filter((m) => m.kind === "work").length,
    };
  });
}
