import { addMonths, type YearMonth, yearMonth } from "@/engine/months";

/**
 * Term start months to offer: the term in progress plus the next few. Uses today's date, which is
 * fine here in the app (the engine itself never reads the clock).
 */
export function upcomingTermStarts(today: Date, count = 5): YearMonth[] {
  const year = today.getFullYear();
  const month = today.getMonth() + 1;
  const currentStart = month >= 9 ? 9 : month >= 5 ? 5 : 1;
  const first = yearMonth(year, currentStart);
  return Array.from({ length: count }, (_, i) => addMonths(first, i * 4));
}
