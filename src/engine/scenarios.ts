import type { Cents } from "./money";
import { addMonths, termLabel, type YearMonth } from "./months";
import { type Pay, type Plan, type PlanInput, type Province, parsePlan, type Term } from "./schema";
import type { PlanFacts } from "./facts";

export type ScenarioChange =
  | { type: "rent"; term: string; monthlyRent: Cents; city?: string }
  | {
      type: "offer";
      term: string;
      pay?: Partial<Pay>;
      city?: string;
      province?: Province;
      lengthMonths?: number;
      signingBonus?: Cents;
    }
  | { type: "spend"; month: YearMonth; amount: Cents; label: string }
  | { type: "term-length"; term: string; lengthMonths: number };

export class ScenarioError extends Error {}

/** Find a term by id or by its label ("Spring 2027"), case-insensitive. */
export function findTerm(plan: Plan, ref: string): Term {
  const wanted = ref.trim().toLowerCase();
  const seasons = plan.seasonNames
    ? Object.fromEntries(Object.entries(plan.seasonNames).map(([k, v]) => [Number(k), v]))
    : undefined;
  const term = plan.terms.find(
    (t) =>
      t.id.toLowerCase() === wanted || termLabel(t.startMonth, seasons).toLowerCase() === wanted,
  );
  if (!term) {
    const known = plan.terms.map((t) => termLabel(t.startMonth, seasons)).join(", ");
    throw new ScenarioError(`No term called "${ref}". Terms: ${known}.`);
  }
  return term;
}

/**
 * Apply one what-if change and return a NEW validated plan (the original is never modified).
 * Changing a term's length moves every later term by the same number of months.
 */
export function applyChange(plan: Plan, change: ScenarioChange): Plan {
  const next = structuredClone(plan) as PlanInput & Plan;

  if (change.type === "spend") {
    next.oneTimeItems = [
      ...next.oneTimeItems,
      {
        id: `what-if-${next.oneTimeItems.length + 1}`,
        month: change.month,
        amount: -Math.abs(change.amount),
        label: change.label,
      },
    ];
    return parsePlan(next);
  }

  const target = findTerm(plan, change.term);
  const index = plan.terms.findIndex((t) => t.id === target.id);
  const term = next.terms[index] as Term;

  switch (change.type) {
    case "rent":
      term.monthlyRent = change.monthlyRent;
      if (change.city) term.city = change.city;
      break;
    case "offer":
      if (term.kind !== "work")
        throw new ScenarioError(`${change.term} is a study term, not a work term.`);
      term.pay = { ...term.pay, ...change.pay, source: "offer" };
      if (change.city) term.city = change.city;
      if (change.province) term.province = change.province;
      if (change.signingBonus !== undefined) term.signingBonus = change.signingBonus;
      if (change.lengthMonths !== undefined)
        return applyChange(parsePlan(next), {
          type: "term-length",
          term: term.id,
          lengthMonths: change.lengthMonths,
        });
      break;
    case "term-length": {
      const delta = change.lengthMonths - term.lengthMonths;
      term.lengthMonths = change.lengthMonths;
      delete (term as { weeksWorked?: number }).weeksWorked; // recompute from the new length
      for (let i = index + 1; i < next.terms.length; i++) {
        const later = next.terms[i] as Term;
        later.startMonth = addMonths(later.startMonth, delta);
      }
      break;
    }
  }
  return parsePlan(next);
}

export interface FactsComparison {
  lowestBalance: Cents;
  endingBalance: Cents;
  monthsBelowZero: number;
}

/** How a scenario differs from the base plan (scenario minus base). */
export function compareFacts(base: PlanFacts, scenario: PlanFacts): FactsComparison {
  return {
    lowestBalance: scenario.lowestBalance - base.lowestBalance,
    endingBalance: scenario.endingBalance - base.endingBalance,
    monthsBelowZero: scenario.monthsBelowZero - base.monthsBelowZero,
  };
}
