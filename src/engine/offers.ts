import { type Cents, sum } from "./money";
import { runPlan } from "./plan";
import { applyChange, findTerm, ScenarioError } from "./scenarios";
import type { Pay, Plan, Province } from "./schema";

/** One offer for a work term (F6). Amounts in cents; leave a field out to keep the plan's value. */
export interface OfferInput {
  label: string;
  pay: Pick<Pay, "type" | "amount"> & { hoursPerWeek?: number };
  city?: string;
  province?: Province;
  monthlyRent?: Cents;
  signingBonus?: Cents;
  relocation?: Cents;
  lengthMonths?: number;
}

export interface OfferResult {
  label: string;
  /** Regular pay plus bonus, relocation and housing stipend, before deductions. */
  gross: Cents;
  /** Income tax, CPP and EI taken off during the term (positive number). */
  deductions: Cents;
  takeHome: Cents;
  /** Rent, living and moving costs during the term (positive number). */
  costs: Cents;
  /** Take-home minus costs: what the term adds to your balance. */
  termNet: Cents;
  lowestBalance: Cents;
  endingBalance: Cents;
  /** Tax refunds (minus amounts owing) across the whole plan. */
  refunds: Cents;
  months: number;
  plan: Plan;
}

const INCOME = new Set(["pay", "bonus", "relocation", "stipend"]);
const COSTS = new Set(["rent", "study-lease", "living", "moving"]);

/** Run each offer through the whole plan and report what the term and the plan end up with. */
export function compareOffers(plan: Plan, termRef: string, offers: OfferInput[]): OfferResult[] {
  const term = findTerm(plan, termRef);
  if (term.kind !== "work") throw new ScenarioError("Offers can only be compared for a work term.");

  return offers.map((offer) => {
    let next = applyChange(plan, {
      type: "offer",
      term: term.id,
      pay: { ...offer.pay },
      city: offer.city,
      province: offer.province,
      signingBonus: offer.signingBonus,
      lengthMonths: offer.lengthMonths,
    });
    if (offer.monthlyRent !== undefined) {
      next = applyChange(next, { type: "rent", term: term.id, monthlyRent: offer.monthlyRent });
    }
    if (offer.relocation !== undefined) {
      next = {
        ...next,
        terms: next.terms.map((t) =>
          t.id === term.id && t.kind === "work" ? { ...t, relocation: offer.relocation! } : t,
        ),
      };
    }
    const result = runPlan(next);
    const rows = result.cashflow.months.filter((m) => m.termId === term.id);
    const items = rows.flatMap((r) => r.items);
    const gross = sum(items.filter((i) => INCOME.has(i.category)).map((i) => i.amount));
    const deductions = -sum(items.filter((i) => i.category === "withholding").map((i) => i.amount));
    const costs = -sum(items.filter((i) => COSTS.has(i.category)).map((i) => i.amount));
    const takeHome = gross - deductions;
    return {
      label: offer.label,
      gross,
      deductions,
      takeHome,
      costs,
      termNet: takeHome - costs,
      lowestBalance: result.facts.lowestBalance,
      endingBalance: result.facts.endingBalance,
      refunds: sum(result.facts.refunds.map((r) => r.amount)),
      months: rows.length,
      plan: next,
    };
  });
}
