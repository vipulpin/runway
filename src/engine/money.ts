/**
 * Money helpers. All money is integer cents (never floating-point dollars).
 * `Cents` is a plain number so it stays JSON-friendly, but every helper here guarantees
 * an integer result, and `assertCents` catches anything that slipped through.
 */
export type Cents = number;

export class MoneyError extends Error {}

/** Throw if `value` isn't a safe integer number of cents. */
export function assertCents(value: number, label = "amount"): Cents {
  if (!Number.isSafeInteger(value)) {
    throw new MoneyError(`${label} must be a whole number of cents, got ${value}`);
  }
  return value;
}

/** Whole dollars to cents, e.g. 1200 → 120000. */
export function dollars(amount: number): Cents {
  return assertCents(roundHalfAwayFromZero(amount * 100), "dollars");
}

/**
 * Round to the nearest integer, halves away from zero (2.5 → 3, -2.5 → -3).
 * The tiny epsilon absorbs float noise such as 0.205 * 1000 = 204.99999999999997.
 */
export function roundHalfAwayFromZero(x: number): number {
  if (!Number.isFinite(x)) throw new MoneyError(`cannot round ${x}`);
  const sign = x < 0 ? -1 : 1;
  return sign * Math.floor(Math.abs(x) + 0.5 + 1e-9);
}

/** Multiply cents by a rate or quantity (tax rate, hours, weeks) and round to the cent. */
export function multiply(amount: Cents, factor: number): Cents {
  return assertCents(roundHalfAwayFromZero(assertCents(amount) * factor), "product");
}

export function sum(amounts: readonly Cents[]): Cents {
  let total = 0;
  for (const a of amounts) total += assertCents(a);
  return assertCents(total, "sum");
}

/**
 * Split `total` into `parts` integer pieces that add back up exactly.
 * The leftover cents go to the earliest pieces: 1000 / 3 → [334, 333, 333].
 */
export function splitEvenly(total: Cents, parts: number): Cents[] {
  assertCents(total);
  if (!Number.isInteger(parts) || parts < 1)
    throw new MoneyError(`parts must be ≥ 1, got ${parts}`);
  const sign = total < 0 ? -1 : 1;
  const abs = Math.abs(total);
  const base = Math.floor(abs / parts);
  const extra = abs - base * parts;
  return Array.from({ length: parts }, (_, i) => sign * (base + (i < extra ? 1 : 0)));
}

/** max(0, amount): used for "tax can't go below zero" style floors. */
export function floorAtZero(amount: Cents): Cents {
  return Math.max(0, assertCents(amount));
}
