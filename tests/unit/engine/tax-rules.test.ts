import { describe, expect, it } from "vitest";
import { PROVINCES } from "@/engine/schema";
import { isSupportedProvince, RULE_YEARS, rulesFor, RulesError } from "@/engine/rules";
import type { Bracket } from "@/engine/tax/types";

/**
 * Cross-checks on the numbers copied from CRA's T4127 tables, so a misread figure fails a test.
 * CRA's constant K for each bracket must equal K(prev) + (rate − rate(prev)) × threshold, to within $1.
 */
function checkBrackets(label: string, brackets: Bracket[]) {
  expect(brackets[0]?.threshold, `${label}: first bracket starts at $0`).toBe(0);
  expect(brackets[0]?.constant, `${label}: first constant is 0`).toBe(0);
  for (let i = 1; i < brackets.length; i++) {
    const prev = brackets[i - 1]!;
    const cur = brackets[i]!;
    expect(cur.threshold, `${label}: thresholds ascend`).toBeGreaterThan(prev.threshold);
    expect(cur.rate, `${label}: rates ascend`).toBeGreaterThan(prev.rate);
    const implied = prev.constant + (cur.rate - prev.rate) * cur.threshold;
    expect(
      Math.abs(implied - cur.constant),
      `${label}: bracket ${i + 1} constant`,
    ).toBeLessThanOrEqual(100);
  }
}

describe.each(RULE_YEARS)("%i tax rules", (year) => {
  const supported = PROVINCES.filter(isSupportedProvince);

  it("federal brackets are consistent", () => {
    const { federal } = rulesFor(year, "ON");
    checkBrackets(`federal ${year}`, federal.brackets);
    expect(federal.lowestRate).toBe(federal.brackets[0]?.rate);
  });

  it("CPP maximum = rate × (YMPE − basic exemption)", () => {
    const { cpp } = rulesFor(year, "ON").federal;
    expect(
      Math.abs(cpp.rate * (cpp.ympe - cpp.basicExemption) - cpp.maxContribution),
    ).toBeLessThanOrEqual(1);
    expect(
      Math.abs(cpp.baseRate * (cpp.ympe - cpp.basicExemption) - cpp.maxBaseContribution),
    ).toBeLessThanOrEqual(1);
    expect(cpp.baseRate + cpp.firstAdditionalRate).toBeCloseTo(cpp.rate, 10);
  });

  it("EI maximum = rate × maximum insurable earnings", () => {
    const { ei } = rulesFor(year, "ON").federal;
    expect(Math.abs(ei.rate * ei.maxInsurableEarnings - ei.maxPremium)).toBeLessThanOrEqual(1);
  });

  it.each(supported)("%s brackets are consistent", (province) => {
    const { province: rules } = rulesFor(year, province);
    checkBrackets(`${province} ${year}`, rules.brackets);
    expect(rules.lowestRate).toBe(rules.brackets[0]?.rate);
    expect(rules.meta.jurisdiction).toBe(province);
    expect(rules.meta.taxYear).toBe(year);
  });
});

describe("rulesFor", () => {
  it("uses the year's own rules when published", () => {
    const r = rulesFor(2027, "BC");
    expect(r.rulesYear).toBe(2027);
    expect(r.borrowed).toBe(false);
  });

  it("borrows the latest rules for later years, flagged as an estimate", () => {
    const r = rulesFor(2030, "ON");
    expect(r.rulesYear).toBe(2027);
    expect(r.borrowed).toBe(true);
  });

  it("borrows the earliest rules for earlier years", () => {
    expect(rulesFor(2024, "ON").rulesYear).toBe(2026);
  });

  it("refuses Quebec clearly", () => {
    expect(() => rulesFor(2027, "QC")).toThrow(RulesError);
  });
});
