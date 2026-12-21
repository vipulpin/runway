import type { PlanFacts } from "@/engine/facts";
import { sum } from "@/engine/money";
import { parseYearMonth, type YearMonth } from "@/engine/months";
import { formatMoney } from "./money-input";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function longMonth(value: YearMonth): string {
  const { year, month } = parseYearMonth(value);
  return `${MONTHS[month - 1]} ${year}`;
}

/** "2028-04-30" -> "April 30, 2028". */
export function longDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  return `${MONTHS[(month ?? 1) - 1]} ${day}, ${year}`;
}

export type Tone = "positive" | "warning" | "negative";

/** Below $500 at the lowest point counts as "close to $0" (docs/04 warning colour). */
const CLOSE_TO_ZERO = 50_000;

export function balanceTone(cents: number): Tone {
  if (cents < 0) return "negative";
  if (cents < CLOSE_TO_ZERO) return "warning";
  return "positive";
}

/** The hero line (docs/04 copy style: numbers first, second person). */
export function heroText(facts: PlanFacts): { headline: string; tone: Tone } {
  const amount = formatMoney(facts.lowestBalance);
  const when = longMonth(facts.lowestBalanceMonth);
  const tone = balanceTone(facts.lowestBalance);
  return {
    tone,
    headline:
      tone === "negative"
        ? `You dip to ${amount} in ${when}.`
        : `Your lowest point is ${amount}, in ${when}.`,
  };
}

/**
 * The plain-English summary built only from engine facts. It's shown when AI is off, and it's the
 * fallback whenever an AI sentence fails the number check (docs/03).
 */
export function summarySentence(facts: PlanFacts): string {
  const parts: string[] = [];
  if (facts.monthsBelowZero > 0 && facts.firstMonthBelowZero) {
    const n = facts.monthsBelowZero;
    parts.push(
      `You're below $0 for ${n} ${n === 1 ? "month" : "months"}, starting ${longMonth(facts.firstMonthBelowZero)}.`,
    );
  } else {
    parts.push("Your money lasts the whole plan.");
  }
  parts.push(`You end ${longMonth(facts.endingMonth)} with ${formatMoney(facts.endingBalance)}.`);
  const refunds = sum(facts.refunds.filter((r) => r.amount > 0).map((r) => r.amount));
  if (refunds > 0) parts.push(`Tax refunds add about ${formatMoney(refunds)}.`);
  return parts.join(" ");
}
