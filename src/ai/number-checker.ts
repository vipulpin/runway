/**
 * The number checker (docs/03): the AI may only repeat numbers the engine gave it. Every number in
 * an AI sentence is extracted, normalised ("$1,200", "1.2k", "-$340", "4%") and must match a
 * number found in the facts. Signs are ignored ("$340 below zero" for -$340 is fine). Anything
 * else and the sentence is thrown away for a template one.
 */

// Optional minus (ASCII or Unicode), optional $, digits with optional thousands commas, optional
// decimals, optional k/m multiplier, optional %. Not preceded by a letter or digit (e.g. "Q3").
const NUMBER =
  /(?<![\p{L}\p{N}.])([-−–]\s?)?\$?\s?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?(?:\s?([kKmM])\b)?(\s?%)?/gu;

/** Absolute values of every number in the text, in the units written (dollars, counts, years). */
export function extractNumbers(text: string): number[] {
  const found: number[] = [];
  for (const match of text.matchAll(NUMBER)) {
    const [, , whole = "", frac = "", suffix] = match;
    let value = Number(`${whole.replace(/,/g, "")}${frac ? `.${frac}` : ""}`);
    if (suffix) value *= suffix.toLowerCase() === "k" ? 1_000 : 1_000_000;
    if (Number.isFinite(value)) found.push(round(value));
  }
  return found;
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Every number that appears anywhere in the facts (numbers, and numbers inside strings). */
export function allowedNumbers(facts: unknown): Set<number> {
  const allowed = new Set<number>();
  const walk = (value: unknown) => {
    if (typeof value === "number" && Number.isFinite(value)) allowed.add(round(Math.abs(value)));
    else if (typeof value === "string") for (const n of extractNumbers(value)) allowed.add(n);
    else if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") Object.values(value).forEach(walk);
  };
  walk(facts);
  return allowed;
}

export interface CheckResult {
  ok: boolean;
  /** Numbers in the text that weren't in the facts. */
  unknown: number[];
}

export function checkNumbers(text: string, facts: unknown): CheckResult {
  const allowed = allowedNumbers(facts);
  const unknown = extractNumbers(text).filter((n) => !allowed.has(n));
  return { ok: unknown.length === 0, unknown };
}
