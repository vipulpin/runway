import { describe, expect, it } from "vitest";
import { allowedNumbers, checkNumbers, extractNumbers } from "@/ai/number-checker";

describe("extractNumbers", () => {
  it.each([
    ["You dip to $340 in March 2028.", [340, 2028]],
    ["You end with $1,200.50.", [1200.5]],
    ["about 1.2k more", [1200]],
    ["a 2m dollar typo", [2000000]],
    ["-$340 and −$25 and – 7", [340, 25, 7]],
    ["rent goes up 4% or 4.5 %", [4, 4.5]],
    ["Spring 2027 for 8 months", [2027, 8]],
    ["no numbers here", []],
    ["Q3 and v2 aren't numbers", []],
    ["1,234,567", [1234567]],
  ])("%j → %j", (text, numbers) => {
    expect(extractNumbers(text)).toEqual(numbers);
  });
});

describe("allowedNumbers", () => {
  it("collects numbers from values and from inside strings, ignoring sign", () => {
    const allowed = allowedNumbers({
      lowest: "-$340",
      month: "March 2028",
      months: 2,
      list: [{ amount: "$1,500" }],
      cents: -12.5,
    });
    expect([...allowed].sort((a, b) => a - b)).toEqual([2, 12.5, 340, 1500, 2028]);
  });
});

describe("checkNumbers", () => {
  const facts = {
    lowestBalance: "-$340",
    lowestMonth: "March 2028",
    ending: "$1,200",
    monthsBelowZero: 2,
  };

  it("passes sentences that only repeat the facts", () => {
    expect(checkNumbers("You're $340 below zero in March 2028, for 2 months.", facts)).toEqual({
      ok: true,
      unknown: [],
    });
    expect(checkNumbers("You finish with 1.2k.", facts).ok).toBe(true);
    expect(checkNumbers("Looks like your money lasts.", facts).ok).toBe(true);
  });

  it("rejects any number the engine didn't produce", () => {
    expect(checkNumbers("You'll have about $1,250 left.", facts)).toEqual({
      ok: false,
      unknown: [1250],
    });
    expect(checkNumbers("That's 3 months below zero.", facts).unknown).toEqual([3]);
    expect(checkNumbers("Saving 10% would help.", facts).unknown).toEqual([10]);
    expect(checkNumbers("In 2029 you recover.", facts).unknown).toEqual([2029]);
  });

  it("does not accept rounding the AI did itself", () => {
    expect(checkNumbers("About $300 at the lowest.", facts).ok).toBe(false);
  });
});
