import { addMonths, type YearMonth } from "./months";

export type TermKind = "study" | "work";

export interface TermSlot {
  kind: TermKind;
  startMonth: YearMonth;
  lengthMonths: number;
}

export class SequenceError extends Error {}

/**
 * Turn a quick pattern like ["study", "study", "work", "study", "work", "work"] into back-to-back
 * terms of `termLength` months, starting at `startMonth`. Neighbouring work terms join into one
 * longer term (two 4-month slots = one 8-month work term, one employer). Study terms stay separate
 * because each has its own tuition bill.
 */
export function termsFromPattern(
  startMonth: YearMonth,
  pattern: readonly TermKind[],
  termLength = 4,
): TermSlot[] {
  if (pattern.length === 0) throw new SequenceError("Add at least one term.");
  if (!Number.isInteger(termLength) || termLength < 1 || termLength > 12) {
    throw new SequenceError("Term length must be 1 to 12 months.");
  }
  const slots: TermSlot[] = [];
  pattern.forEach((kind, i) => {
    const start = addMonths(startMonth, i * termLength);
    const last = slots[slots.length - 1];
    if (kind === "work" && last?.kind === "work") {
      last.lengthMonths += termLength;
    } else {
      slots.push({ kind, startMonth: start, lengthMonths: termLength });
    }
  });
  return slots;
}
