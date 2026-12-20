import { type Cents, sum } from "./money";
import type { YearMonth } from "./months";
import type { CashflowResult, Category } from "./cashflow";

/**
 * The plan's headline numbers. These are the ONLY numbers the AI may use (docs/03):
 * the number checker rejects any AI sentence containing a number not found here.
 */
export interface PlanFacts {
  startMonth: YearMonth;
  endMonth: YearMonth;
  startingBalance: Cents;
  lowestBalance: Cents;
  lowestBalanceMonth: YearMonth;
  monthsBelowZero: number;
  firstMonthBelowZero: YearMonth | null;
  endingBalance: Cents;
  endingMonth: YearMonth;
  totalMoneyIn: Cents;
  totalMoneyOut: Cents;
  /** Largest spending category over the whole plan. */
  biggestCost: { category: Category; amount: Cents } | null;
  refunds: { month: YearMonth; amount: Cents }[];
}

export class FactsError extends Error {}

export function computeFacts(result: CashflowResult): PlanFacts {
  const [first] = result.months;
  const last = result.months[result.months.length - 1];
  if (!first || !last) throw new FactsError("No months to summarise.");

  // Lowest month-end balance; ties go to the earliest month.
  let lowest = first;
  for (const row of result.months) if (row.balance < lowest.balance) lowest = row;

  const below = result.months.filter((row) => row.balance < 0);

  const costByCategory = new Map<Category, Cents>();
  for (const row of result.months) {
    for (const item of row.items) {
      if (item.amount < 0) {
        costByCategory.set(item.category, (costByCategory.get(item.category) ?? 0) - item.amount);
      }
    }
  }
  let biggestCost: PlanFacts["biggestCost"] = null;
  for (const [category, amount] of costByCategory) {
    if (!biggestCost || amount > biggestCost.amount) biggestCost = { category, amount };
  }

  const refunds = result.months.flatMap((row) =>
    row.items
      .filter((i) => i.category === "refund")
      .map((i) => ({ month: row.month, amount: i.amount })),
  );

  return {
    startMonth: first.month,
    endMonth: last.month,
    startingBalance: result.startingBalance,
    lowestBalance: lowest.balance,
    lowestBalanceMonth: lowest.month,
    monthsBelowZero: below.length,
    firstMonthBelowZero: below[0]?.month ?? null,
    endingBalance: last.balance,
    endingMonth: last.month,
    totalMoneyIn: sum(result.months.map((r) => r.moneyIn)),
    totalMoneyOut: sum(result.months.map((r) => r.moneyOut)),
    biggestCost,
    refunds,
  };
}
