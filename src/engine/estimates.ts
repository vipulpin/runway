import { type Cents, roundHalfAwayFromZero } from "./money";
import type { Province } from "./schema";

/**
 * Estimates from public data, passed in by the app (src/data/*.json, built by data-pipeline/).
 * The engine never loads files itself, so these functions stay pure and easy to test.
 */

export interface TuitionRow {
  province: string;
  fieldOfStudy: string;
  academicYear: string;
  annualCents: Cents;
}

export interface WageRow {
  roleCategory: string;
  roleLabel?: string;
  noc: string;
  nocTitle: string;
  province: string;
  lowCents: Cents;
  medianCents: Cents;
  highCents: Cents;
  referencePeriod: string;
}

export interface RentRow {
  city: string;
  province: string;
  unitType: string;
  quarter: string;
  monthlyCents: Cents;
}

export interface Estimate {
  amount: Cents;
  /** Plain-English source, always shown next to the number. */
  source: string;
}

const TOTAL_FIELD = "Total, field of study";

export interface FeeRow {
  province: string;
  academicYear: string;
  annualCents: Cents;
}

/**
 * Additional compulsory fees (athletics, health plan, student union...) for one study term:
 * StatCan's provincial average for undergraduates, divided by 2. Falls back to Canada.
 */
export function estimateFeesPerTerm(rows: readonly FeeRow[], province: Province): Estimate | null {
  for (const p of [province, "CA"]) {
    const row = rows.find((r) => r.province === p);
    if (row) {
      const where = p === "CA" ? "Canada" : p;
      return {
        amount: roundHalfAwayFromZero(row.annualCents / 2),
        source: `Statistics Canada average compulsory fees, ${where}, ${row.academicYear}, ÷ 2 terms`,
      };
    }
  }
  return null;
}

/**
 * Tuition for one study term: StatCan's average undergraduate tuition for the province and field,
 * divided by 2 (two study terms per academic year). Falls back to all fields, then to Canada.
 */
export function estimateTuitionPerTerm(
  rows: readonly TuitionRow[],
  province: Province,
  fieldOfStudy: string,
): Estimate | null {
  const candidates: [string, string][] = [
    [province, fieldOfStudy],
    [province, TOTAL_FIELD],
    ["CA", fieldOfStudy],
    ["CA", TOTAL_FIELD],
  ];
  for (const [p, field] of candidates) {
    const row = rows.find((r) => r.province === p && r.fieldOfStudy === field);
    if (row) {
      const where = p === "CA" ? "Canada" : p;
      const what = field === TOTAL_FIELD ? "all programs" : field;
      return {
        amount: roundHalfAwayFromZero(row.annualCents / 2),
        source: `Statistics Canada average tuition, ${where}, ${what}, ${row.academicYear}, ÷ 2 terms`,
      };
    }
  }
  return null;
}

export type WageLevel = "low" | "median";

/**
 * Hourly pay for a role category from Job Bank: the average of the category's occupations in the
 * province (or Canada). "low" (≈10th percentile) is the conservative co-op estimate; "median" is
 * the optimistic one (docs/09 #5).
 */
export function estimateHourlyPay(
  rows: readonly WageRow[],
  roleCategory: string,
  province: Province,
  level: WageLevel = "low",
): Estimate | null {
  for (const p of [province, "CA"]) {
    const matches = rows.filter((r) => r.roleCategory === roleCategory && r.province === p);
    if (matches.length > 0) {
      const total = matches.reduce((s, r) => s + (level === "low" ? r.lowCents : r.medianCents), 0);
      const where = p === "CA" ? "Canada" : p;
      return {
        amount: roundHalfAwayFromZero(total / matches.length),
        source: `Job Bank ${level} wage, ${where}, ${matches[0]!.referencePeriod}`,
      };
    }
  }
  return null;
}

/** Average asking rent for a city and unit type (default: a room, which most co-op students rent). */
export function estimateRent(
  rows: readonly RentRow[],
  city: string,
  unitType = "Room",
): Estimate | null {
  const row = rows.find((r) => r.city === city && r.unitType === unitType);
  if (!row) return null;
  return {
    amount: row.monthlyCents,
    source: `Statistics Canada average asking rent, ${row.city}, ${row.unitType.toLowerCase()}, ${row.quarter}`,
  };
}
