import { type Cents, multiply } from "./money";
import { termLabel } from "./months";
import { runPlan } from "./plan";
import type { Plan, Term } from "./schema";

/**
 * "Improve accuracy" cards (docs/01): each estimate in the plan, ranked by how much replacing it
 * with a real number could move the lowest balance. The impact is measured by re-running the
 * engine with the estimate swung by a plausible range, so the number is real, not a guess.
 */
export interface AccuracyCard {
  id: string;
  termId: string;
  kind: "pay" | "tuition" | "work-rent";
  title: string;
  /** Up to this many cents of change to the lowest balance. */
  impact: Cents;
}

/** How far an estimate might be off, for measuring impact. */
const PAY_RANGE = 0.25;
const TUITION_RANGE = 0.2;
const RENT_RANGE = 0.25;

function withTerm(plan: Plan, termId: string, change: (t: Term) => Term): Plan {
  return { ...plan, terms: plan.terms.map((t) => (t.id === termId ? change(t) : t)) };
}

function impactOf(plan: Plan, base: Cents, variants: Plan[]): Cents {
  return Math.max(0, ...variants.map((v) => Math.abs(runPlan(v).facts.lowestBalance - base)));
}

export function accuracyCards(plan: Plan, limit = 3): AccuracyCard[] {
  const base = runPlan(plan).facts.lowestBalance;
  const names = plan.seasonNames;
  const cards: AccuracyCard[] = [];

  for (const term of plan.terms) {
    const label = termLabel(term.startMonth, names);
    if (term.kind === "work" && term.pay.source !== "offer") {
      const swing = (f: number) =>
        withTerm(plan, term.id, (t) =>
          t.kind === "work" ? { ...t, pay: { ...t.pay, amount: multiply(t.pay.amount, f) } } : t,
        );
      cards.push({
        id: `pay-${term.id}`,
        termId: term.id,
        kind: "pay",
        title: `Add your real pay for ${label}`,
        impact: impactOf(plan, base, [swing(1 - PAY_RANGE), swing(1 + PAY_RANGE)]),
      });
    }
    if (term.kind === "work" && term.monthlyRent === plan.defaults.monthlyRent && !term.city) {
      const more = withTerm(plan, term.id, (t) => ({
        ...t,
        monthlyRent: multiply(t.monthlyRent, 1 + RENT_RANGE),
      }));
      cards.push({
        id: `rent-${term.id}`,
        termId: term.id,
        kind: "work-rent",
        title: `Add rent for your ${label} work city`,
        impact: impactOf(plan, base, [more]),
      });
    }
    if (term.kind === "study" && term.tuitionSource === "statcan") {
      const swing = (f: number) =>
        withTerm(plan, term.id, (t) =>
          t.kind === "study" ? { ...t, tuition: multiply(t.tuition, f) } : t,
        );
      cards.push({
        id: `tuition-${term.id}`,
        termId: term.id,
        kind: "tuition",
        title: `Add your real tuition for ${label}`,
        impact: impactOf(plan, base, [swing(1 - TUITION_RANGE), swing(1 + TUITION_RANGE)]),
      });
    }
  }

  return cards
    .filter((c) => c.impact > 0)
    .sort((a, b) => b.impact - a.impact || a.id.localeCompare(b.id))
    .slice(0, limit);
}
