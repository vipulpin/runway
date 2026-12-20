import { describe, expect, it } from "vitest";
import {
  assertCents,
  dollars,
  floorAtZero,
  MoneyError,
  multiply,
  roundHalfAwayFromZero,
  splitEvenly,
  sum,
} from "@/engine/money";

describe("assertCents", () => {
  it("accepts whole cents, including negatives and zero", () => {
    expect(assertCents(0)).toBe(0);
    expect(assertCents(-34000)).toBe(-34000);
  });
  it.each([1.5, NaN, Infinity, 2 ** 60])("rejects %s", (v) => {
    expect(() => assertCents(v)).toThrow(MoneyError);
  });
});

describe("dollars", () => {
  it("converts to cents", () => {
    expect(dollars(1200)).toBe(120000);
    expect(dollars(19.99)).toBe(1999); // 19.99 * 100 is 1998.9999999999998 in floating point
    expect(dollars(-0.01)).toBe(-1);
  });
});

describe("roundHalfAwayFromZero", () => {
  it.each([
    [2.5, 3],
    [-2.5, -3],
    [2.4999, 2],
    [0.205 * 1000, 205], // float noise: 204.99999999999997
    [0, 0],
  ])("%s → %s", (x, want) => {
    expect(roundHalfAwayFromZero(x)).toBe(want);
  });
});

describe("multiply", () => {
  it("multiplies and rounds to the cent", () => {
    expect(multiply(2500, 37.5)).toBe(93750); // $25/h × 37.5 h
    expect(multiply(100001, 0.15)).toBe(15000); // 15000.15 → 15000
    expect(multiply(-333, 0.5)).toBe(-167);
  });
  it("rejects non-integer input", () => {
    expect(() => multiply(1.5, 2)).toThrow(MoneyError);
  });
});

describe("sum", () => {
  it("adds cents", () => {
    expect(sum([100, -50, 25])).toBe(75);
    expect(sum([])).toBe(0);
  });
});

describe("splitEvenly", () => {
  it.each([
    [1000, 3, [334, 333, 333]],
    [1000, 4, [250, 250, 250, 250]],
    [2, 3, [1, 1, 0]],
    [-1000, 3, [-334, -333, -333]],
    [0, 2, [0, 0]],
  ])("splits %s into %s parts", (total, parts, want) => {
    const got = splitEvenly(total, parts);
    expect(got).toEqual(want);
    expect(sum(got)).toBe(total);
  });
  it("rejects zero parts", () => {
    expect(() => splitEvenly(100, 0)).toThrow(MoneyError);
  });
});

describe("floorAtZero", () => {
  it("never goes below zero", () => {
    expect(floorAtZero(-5)).toBe(0);
    expect(floorAtZero(5)).toBe(5);
  });
});
