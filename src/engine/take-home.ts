import { type Cents, sum } from "./money";
import type { Plan } from "./schema";
import type { PlanTax } from "./tax/plan-tax";

export interface WorkTermMonthly {
  termId: string;
  /** Average gross pay a month, before tax (bonuses and stipends spread over the term). */
  grossPerMonth: Cents;
  /** Average after income tax, CPP and EI are taken off. */
  takeHomePerMonth: Cents;
}

/** What each work term pays a month on average, before and after deductions (docs/02). */
export function workTermMonthly(plan: Plan, tax: PlanTax): Record<string, WorkTermMonthly> {
  const out: Record<string, WorkTermMonthly> = {};
  for (const term of plan.terms) {
    if (term.kind !== "work") continue;
    const months = tax.deductions[term.id] ?? [];
    if (months.length === 0) continue;
    const gross = sum(months.map((m) => m.taxablePay));
    const taken = sum(months.map((m) => m.incomeTax + m.cpp + m.ei));
    out[term.id] = {
      termId: term.id,
      grossPerMonth: Math.round(gross / months.length),
      takeHomePerMonth: Math.round((gross - taken) / months.length),
    };
  }
  return out;
}
