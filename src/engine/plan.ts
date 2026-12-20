import { type CashflowResult, runCashflow } from "./cashflow";
import { computeFacts, type PlanFacts } from "./facts";
import type { Plan } from "./schema";
import { type PlanTax, planTax } from "./tax/plan-tax";

export interface PlanResult {
  cashflow: CashflowResult;
  facts: PlanFacts;
  tax: PlanTax;
}

/** Everything the app shows, from one validated plan: tax, month-by-month cash flow, and facts. */
export function runPlan(plan: Plan): PlanResult {
  const tax = planTax(plan);
  const cashflow = runCashflow(plan, {
    withholding: tax.withholding,
    vacationPayRate: tax.vacationPayRate,
    extraItems: tax.refundItems,
  });
  return { cashflow, facts: computeFacts(cashflow), tax };
}
