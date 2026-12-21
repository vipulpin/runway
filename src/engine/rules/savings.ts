/**
 * Registered savings limits (docs/02 "Savings"). Federal, so one file with figures by year.
 * Used only to explain the savings split; the engine never assumes how much room a student has.
 */
import type { Cents } from "../money";
import type { RuleMeta } from "./meta";

export const meta: RuleMeta = {
  jurisdiction: "CA",
  taxYear: 2027,
  source:
    "https://www.canada.ca/en/revenue-agency/services/tax/registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html",
  alsoSee: [
    "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/contributing-your-fhsa.html",
  ],
  checkedOn: "2026-12-20",
  status: "verified",
  note: "TFSA and RRSP dollar limits from the CRA limits table; FHSA figures from the CRA participation room formula.",
};

export interface SavingsYear {
  /** TFSA dollar limit for the year (new room added on January 1). */
  tfsaLimit: Cents;
  /** RRSP dollar limit: the most new RRSP room anyone can earn for the year. */
  rrspLimit: Cents;
}

export const SAVINGS_BY_YEAR: Record<number, SavingsYear> = {
  2026: { tfsaLimit: 700_000, rrspLimit: 3_381_000 },
  2027: { tfsaLimit: 750_000, rrspLimit: 3_539_000 },
};

export const FHSA = {
  /** New participation room each year after the account is opened. */
  annual: 800_000,
  lifetime: 4_000_000,
  /** Unused room carried into the next year is capped at this. */
  carryForwardMax: 800_000,
} as const;

/** New RRSP room is 18% of the previous year's earned income, up to the year's dollar limit. */
export const RRSP_EARNED_INCOME_RATE = 0.18;

const YEARS = Object.keys(SAVINGS_BY_YEAR)
  .map(Number)
  .sort((a, b) => a - b);

/** Limits for a year. Later years reuse the latest published figures and say so. */
export function savingsYear(year: number): SavingsYear & { year: number; borrowed: boolean } {
  const exact = SAVINGS_BY_YEAR[year];
  if (exact) return { ...exact, year, borrowed: false };
  const nearest = year > (YEARS[YEARS.length - 1] as number) ? YEARS[YEARS.length - 1] : YEARS[0];
  return {
    ...(SAVINGS_BY_YEAR[nearest as number] as SavingsYear),
    year: nearest as number,
    borrowed: true,
  };
}
