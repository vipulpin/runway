import { roundHalfAwayFromZero } from "@/engine/money";

/**
 * Typed money input (docs/04): accepts "1200", "1,200", "$1,200", "1200.50", "1.2k" and "2m".
 * Returns integer cents, or null when the text isn't a number. No floating-point dollars: the
 * digits are scaled as integers.
 */
export function parseMoney(text: string, { allowNegative = false } = {}): number | null {
  const cleaned = text.replace(/[\s,$]/g, "").replace(/^\((.*)\)$/, "-$1");
  const match = /^(-)?(\d*)(?:\.(\d*))?([km])?$/i.exec(cleaned);
  if (!match) return null;
  const [, minus, whole = "", frac = "", suffix] = match;
  if (whole === "" && frac === "") return null;
  if (minus && !allowNegative) return null;

  const scale = suffix?.toLowerCase() === "k" ? 3 : suffix?.toLowerCase() === "m" ? 6 : 0;
  const digits = Number(`${whole || "0"}${frac}`);
  const shift = 2 + scale - frac.length; // power of ten that turns the digits into cents
  const cents = shift >= 0 ? digits * 10 ** shift : roundHalfAwayFromZero(digits / 10 ** -shift);
  if (!Number.isSafeInteger(cents)) return null;
  return minus ? -cents : cents;
}

const whole = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 0,
});
const exact = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" });

/** "$1,200" (rounded to the dollar, halves away from zero), or "$1,200.50" with `showCents`. */
export function formatMoney(cents: number, { showCents = false } = {}): string {
  if (showCents) return exact.format(cents / 100);
  return whole.format(roundHalfAwayFromZero(cents / 100));
}

/** The plain number for an input box: "1200" or "1200.50". */
export function moneyToInput(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const dollars = Math.floor(abs / 100);
  const rest = abs % 100;
  return rest === 0 ? `${sign}${dollars}` : `${sign}${dollars}.${String(rest).padStart(2, "0")}`;
}
