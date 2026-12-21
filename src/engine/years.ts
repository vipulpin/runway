import type { CashflowResult, Category, LineItem, MonthRow } from "./cashflow";
import { type Cents, sum } from "./money";
import { yearOf, type YearMonth } from "./months";

/** Money in, after tax, grouped the way students think about it. */
export type InGroup = "pay" | "grants" | "loans" | "refund" | "other-in";
/** Money out, grouped. Tax taken off pay isn't here: pay is counted after tax. */
export type OutGroup = "tuition" | "housing" | "living" | "books" | "tax-owing" | "other-out";

const IN_OF: Partial<Record<Category, InGroup>> = {
  pay: "pay",
  bonus: "pay",
  relocation: "pay",
  stipend: "pay",
  withholding: "pay",
  "part-time": "other-in",
  scholarship: "grants",
  "student-aid": "grants",
  "student-loan": "loans",
};
const OUT_OF: Partial<Record<Category, OutGroup>> = {
  tuition: "tuition",
  fees: "tuition",
  residence: "housing",
  rent: "housing",
  "study-lease": "housing",
  living: "living",
  books: "books",
  moving: "other-out",
};

/** Which side and group a line item belongs to. Signed items (refunds, one-time) depend on sign. */
export function groupOf(
  item: LineItem,
): { side: "in"; group: InGroup } | { side: "out"; group: OutGroup } {
  const inGroup = IN_OF[item.category];
  if (inGroup) return { side: "in", group: inGroup };
  const outGroup = OUT_OF[item.category];
  if (outGroup) return { side: "out", group: outGroup };
  if (item.category === "refund") {
    return item.amount >= 0 ? { side: "in", group: "refund" } : { side: "out", group: "tax-owing" };
  }
  return item.amount >= 0 ? { side: "in", group: "other-in" } : { side: "out", group: "other-out" };
}

export interface YearSummary {
  year: number;
  /** Months of the plan in this year (months after the last term are left out). */
  months: MonthRow[];
  /** Balance before the year's first month in the plan. */
  startBalance: Cents;
  endBalance: Cents;
  /** After tax: pay is counted once tax, CPP and EI are taken off. */
  moneyIn: Cents;
  moneyOut: Cents;
  moneyInBy: { group: InGroup; amount: Cents }[];
  moneyOutBy: { group: OutGroup; amount: Cents }[];
  lowest: { month: YearMonth; balance: Cents };
  studyMonths: number;
  workMonths: number;
  /** Student loans received so far, as of the end of this year (owed back after school). */
  loansOwed: Cents;
  /** Last year only: refunds or balances owing that arrive after the last term. */
  later: { month: YearMonth; amount: Cents }[];
}

function totals<G extends string>(map: Map<G, Cents>): { group: G; amount: Cents }[] {
  return [...map.entries()]
    .filter(([, amount]) => amount !== 0)
    .map(([group, amount]) => ({ group, amount }))
    .sort((a, b) => b.amount - a.amount);
}

/**
 * The plan cut into calendar years for the year-by-year view (docs/04). Months after the last
 * term (kept by the cash flow only so later tax refunds land) are left out; their refunds are
 * listed on the last year instead, so a year of $0 rent and food never shows up.
 */
export function yearSummaries(cashflow: Pick<CashflowResult, "months">): YearSummary[] {
  const inPlan = cashflow.months.filter((m) => m.kind !== "after");
  const after = cashflow.months.filter((m) => m.kind === "after");
  const byYear = new Map<number, MonthRow[]>();
  for (const row of inPlan) {
    const year = yearOf(row.month);
    const rows = byYear.get(year) ?? [];
    rows.push(row);
    byYear.set(year, rows);
  }
  let owed = 0;
  const out: YearSummary[] = [];
  for (const [year, months] of byYear) {
    const first = months[0]!;
    const last = months[months.length - 1]!;
    // Lowest month-end balance; ties go to the earliest month.
    let lowest = first;
    for (const row of months) if (row.balance < lowest.balance) lowest = row;
    const ins = new Map<InGroup, Cents>();
    const outs = new Map<OutGroup, Cents>();
    for (const item of months.flatMap((m) => m.items)) {
      const g = groupOf(item);
      if (g.side === "in") ins.set(g.group, (ins.get(g.group) ?? 0) + item.amount);
      else outs.set(g.group, (outs.get(g.group) ?? 0) - item.amount);
      if (item.category === "student-loan") owed += item.amount;
    }
    const moneyInBy = totals(ins);
    const moneyOutBy = totals(outs);
    out.push({
      year,
      months,
      startBalance: first.balance - first.net,
      endBalance: last.balance,
      moneyIn: sum(moneyInBy.map((g) => g.amount)),
      moneyOut: sum(moneyOutBy.map((g) => g.amount)),
      moneyInBy,
      moneyOutBy,
      lowest: { month: lowest.month, balance: lowest.balance },
      studyMonths: months.filter((m) => m.kind === "study").length,
      workMonths: months.filter((m) => m.kind === "work").length,
      loansOwed: owed,
      later: [],
    });
  }
  const lastYear = out[out.length - 1];
  if (lastYear) {
    lastYear.later = after
      .filter((m) => m.net !== 0)
      .map((m) => ({ month: m.month, amount: m.net }));
  }
  return out;
}
