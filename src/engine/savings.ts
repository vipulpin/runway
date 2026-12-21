import { type Cents, floorAtZero } from "./money";
import { addMonths, termLabel, type YearMonth, yearOf } from "./months";
import { runPlan } from "./plan";
import { FHSA, savingsYear } from "./rules/savings";
import { findTerm, ScenarioError } from "./scenarios";
import type { Plan } from "./schema";

export interface SplitOptions {
  /** Months of default rent and living costs to hold as an emergency fund. Default 3. */
  emergencyMonths?: number;
  /** Already set aside for emergencies. Default 0. */
  emergencySaved?: Cents;
  /** TFSA room. Default: that year's TFSA dollar limit (flagged as assumed). */
  tfsaRoom?: Cents;
  /** Saving for a first home (FHSA). Default false. */
  fhsa?: boolean;
  /** RRSP room from the latest notice of assessment. Default 0 (unknown). */
  rrspRoom?: Cents;
}

export type SplitKey = "next-terms" | "emergency" | "tfsa" | "fhsa" | "rrsp" | "left";

export interface SplitStep {
  key: SplitKey;
  amount: Cents;
  /** The most this step could take (room or target), when there is one. */
  cap?: Cents;
  /** One-line reason. Explains, never advises (docs/02). */
  reason: string;
  /** Set when a default was assumed, saying what to check. */
  assumed?: string;
}

export interface SavingsSplit {
  termLabel: string;
  /** Last month of the work term. */
  month: YearMonth;
  balance: Cents;
  /** What could move without the balance going below $0 later in the plan. */
  available: Cents;
  /** True when the balance goes below $0 later even if nothing moves. */
  shortfallLater: boolean;
  limitsYear: number;
  limitsBorrowed: boolean;
  steps: SplitStep[];
}

/**
 * F8: an order for money left at the end of a work term: next terms → emergency fund → TFSA →
 * FHSA → RRSP. "Available" is the lowest balance from that month to the end of the plan, so moving
 * it never pushes a later month below $0.
 */
export function savingsSplit(
  plan: Plan,
  termRef: string,
  options: SplitOptions = {},
): SavingsSplit {
  const term = findTerm(plan, termRef);
  if (term.kind !== "work") throw new ScenarioError("The savings split starts from a work term.");
  const end = addMonths(term.startMonth, term.lengthMonths - 1);
  const rows = runPlan(plan).cashflow.months;
  const index = rows.findIndex((r) => r.month === end);
  const after = rows.slice(index);
  const balance = rows[index]?.balance ?? 0;
  const lowestLater = Math.min(...after.map((r) => r.balance));
  const available = floorAtZero(Math.min(balance, lowestLater));
  const limits = savingsYear(yearOf(end));

  const steps: SplitStep[] = [];
  let rest = available;
  const take = (key: SplitKey, cap: Cents, reason: string, assumed?: string) => {
    const amount = Math.min(rest, floorAtZero(cap));
    rest -= amount;
    steps.push({ key, amount, cap, reason, ...(assumed ? { assumed } : {}) });
  };

  steps.push({
    key: "next-terms",
    amount: floorAtZero(balance - available),
    reason:
      "Kept in your account so the plan never goes below $0 later, including the next study term.",
  });
  const months = options.emergencyMonths ?? 3;
  take(
    "emergency",
    months * (plan.defaults.monthlyRent + plan.defaults.monthlyLiving) -
      (options.emergencySaved ?? 0),
    `About ${months} months of rent and living costs, in an account you can reach quickly.`,
  );
  take(
    "tfsa",
    options.tfsaRoom ?? limits.tfsaLimit,
    "Growth in a TFSA isn't taxed, and you can take money out at any time.",
    options.tfsaRoom === undefined
      ? `Assumes ${limits.year}'s full TFSA room is unused. Your room is in CRA My Account.`
      : undefined,
  );
  if (options.fhsa) {
    take(
      "fhsa",
      FHSA.annual,
      "If you're saving for a first home: contributions are deductible and qualifying withdrawals aren't taxed.",
    );
  }
  take(
    "rrsp",
    options.rrspRoom ?? 0,
    "Contributions lower taxable income. Students in low brackets can contribute now and claim the deduction in a later, higher-income year.",
    options.rrspRoom === undefined
      ? "Add your RRSP room from your latest notice of assessment."
      : undefined,
  );
  steps.push({ key: "left", amount: rest, reason: "Not placed in any step above." });

  return {
    termLabel: termLabel(term.startMonth, plan.seasonNames),
    month: end,
    balance,
    available,
    shortfallLater: lowestLater < 0,
    limitsYear: limits.year,
    limitsBorrowed: limits.borrowed,
    steps,
  };
}
