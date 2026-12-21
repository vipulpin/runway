import type { PlanFacts } from "@/engine/facts";
import { formatMoney } from "@/lib/money-input";
import { longMonth } from "@/lib/plan-text";

/**
 * What the AI is allowed to know about a plan: the engine's facts, already formatted the way the
 * app shows them. No names, schools, companies or notes (docs/03: send only what's needed).
 */
export interface SummaryFacts {
  lowestBalance: string;
  lowestBalanceMonth: string;
  monthsBelowZero: number;
  firstMonthBelowZero: string | null;
  endingBalance: string;
  endingMonth: string;
  refunds: { amount: string; month: string; owing: boolean }[];
  biggestCost: { category: string; amount: string } | null;
}

export function summaryFacts(facts: PlanFacts): SummaryFacts {
  return {
    lowestBalance: formatMoney(facts.lowestBalance),
    lowestBalanceMonth: longMonth(facts.lowestBalanceMonth),
    monthsBelowZero: facts.monthsBelowZero,
    firstMonthBelowZero: facts.firstMonthBelowZero ? longMonth(facts.firstMonthBelowZero) : null,
    endingBalance: formatMoney(facts.endingBalance),
    endingMonth: longMonth(facts.endingMonth),
    refunds: facts.refunds.map((r) => ({
      amount: formatMoney(Math.abs(r.amount)),
      month: longMonth(r.month),
      owing: r.amount < 0,
    })),
    biggestCost: facts.biggestCost
      ? { category: facts.biggestCost.category, amount: formatMoney(facts.biggestCost.amount) }
      : null,
  };
}
