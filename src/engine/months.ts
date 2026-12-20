/**
 * Calendar months as "YYYY-MM" strings. The engine's time unit is one calendar month (docs/02).
 * Strings sort correctly, serialise to JSON cleanly and never involve time zones.
 */
export type YearMonth = string;

const PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;
const SHORT_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export class MonthError extends Error {}

export function isYearMonth(value: string): boolean {
  return PATTERN.test(value);
}

export function parseYearMonth(value: YearMonth): { year: number; month: number } {
  const match = PATTERN.exec(value);
  if (!match) throw new MonthError(`expected YYYY-MM, got ${JSON.stringify(value)}`);
  return { year: Number(match[1]), month: Number(match[2]) };
}

export function yearMonth(year: number, month: number): YearMonth {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new MonthError(`invalid year/month ${year}/${month}`);
  }
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;
}

/** Months since year 0, so month arithmetic is plain integer arithmetic. */
function toIndex(value: YearMonth): number {
  const { year, month } = parseYearMonth(value);
  return year * 12 + (month - 1);
}

function fromIndex(index: number): YearMonth {
  return yearMonth(Math.floor(index / 12), (index % 12) + 1);
}

export function addMonths(value: YearMonth, count: number): YearMonth {
  if (!Number.isInteger(count)) throw new MonthError(`count must be an integer, got ${count}`);
  return fromIndex(toIndex(value) + count);
}

/** Whole months from `a` to `b` (positive when b is later). */
export function monthsBetween(a: YearMonth, b: YearMonth): number {
  return toIndex(b) - toIndex(a);
}

export function compareMonths(a: YearMonth, b: YearMonth): number {
  return monthsBetween(b, a);
}

/** `count` consecutive months starting at `start`. */
export function monthRange(start: YearMonth, count: number): YearMonth[] {
  if (!Number.isInteger(count) || count < 0)
    throw new MonthError(`count must be ≥ 0, got ${count}`);
  const first = toIndex(start);
  return Array.from({ length: count }, (_, i) => fromIndex(first + i));
}

export function yearOf(value: YearMonth): number {
  return parseYearMonth(value).year;
}

export function monthOf(value: YearMonth): number {
  return parseYearMonth(value).month;
}

/** "Mar 2028" */
export function monthLabel(value: YearMonth): string {
  const { year, month } = parseYearMonth(value);
  return `${SHORT_NAMES[month - 1]} ${year}`;
}

/**
 * Season names for term labels. Schools differ ("Spring" at Waterloo, "Summer" elsewhere),
 * so the names are data passed in, never hard-coded per school here.
 */
export type SeasonNames = Readonly<Record<number, string>>;

export const DEFAULT_SEASON_NAMES: SeasonNames = { 1: "Winter", 5: "Summer", 9: "Fall" };

/** "Winter 2027" for a term starting in January 2027; falls back to "Mar 2027" for odd starts. */
export function termLabel(start: YearMonth, seasons: SeasonNames = DEFAULT_SEASON_NAMES): string {
  const { year, month } = parseYearMonth(start);
  const season = seasons[month];
  return season ? `${season} ${year}` : monthLabel(start);
}
