import { describe, expect, it } from "vitest";
import { formatMoney, moneyToInput, parseMoney } from "@/lib/money-input";

describe("parseMoney", () => {
  it.each([
    ["1200", 120_000],
    ["1,200", 120_000],
    ["$1,200", 120_000],
    [" $ 1 200 ", 120_000],
    ["1200.5", 120_050],
    ["1200.55", 120_055],
    ["1200.555", 120_056],
    ["1.2k", 120_000],
    ["1.25K", 125_000],
    ["2m", 200_000_000],
    [".5", 50],
    ["0", 0],
  ])("%s → %i cents", (text, cents) => {
    expect(parseMoney(text)).toBe(cents);
  });

  it.each(["", "abc", "1.2.3", "$", "k", "12x", "--5"])("rejects %j", (text) => {
    expect(parseMoney(text)).toBeNull();
  });

  it("only accepts negatives when allowed", () => {
    expect(parseMoney("-340")).toBeNull();
    expect(parseMoney("-340", { allowNegative: true })).toBe(-34_000);
    expect(parseMoney("($340)", { allowNegative: true })).toBe(-34_000);
  });
});

describe("formatMoney", () => {
  it("rounds to whole dollars at display time only", () => {
    expect(formatMoney(120_050)).toBe("$1,201");
    expect(formatMoney(120_049)).toBe("$1,200");
    expect(formatMoney(-34_000)).toBe("-$340");
    expect(formatMoney(0)).toBe("$0");
  });
  it("can show cents", () => {
    expect(formatMoney(120_050, { showCents: true })).toBe("$1,200.50");
  });
});

describe("moneyToInput", () => {
  it.each([
    [120_000, "1200"],
    [120_050, "1200.50"],
    [5, "0.05"],
    [-34_000, "-340"],
  ])("%i → %s", (cents, text) => {
    expect(moneyToInput(cents)).toBe(text);
    expect(parseMoney(text, { allowNegative: true })).toBe(cents);
  });
});
