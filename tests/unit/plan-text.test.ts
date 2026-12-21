import { describe, expect, it } from "vitest";
import type { PlanFacts } from "@/engine/facts";
import { balanceTone, heroText, longDate, longMonth, summarySentence } from "@/lib/plan-text";

const facts = (overrides: Partial<PlanFacts> = {}): PlanFacts => ({
  startMonth: "2027-01",
  endMonth: "2028-04",
  startingBalance: 300_000,
  lowestBalance: 34_000,
  lowestBalanceMonth: "2028-03",
  monthsBelowZero: 0,
  firstMonthBelowZero: null,
  endingBalance: 120_000,
  endingMonth: "2028-05",
  totalMoneyIn: 0,
  totalMoneyOut: 0,
  biggestCost: null,
  refunds: [],
  ...overrides,
});

describe("plan text", () => {
  it("names months in full", () => {
    expect(longMonth("2028-03")).toBe("March 2028");
    expect(longDate("2028-02-29")).toBe("February 29, 2028");
  });

  it("picks a tone that never relies on colour alone (the words differ too)", () => {
    expect(balanceTone(-1)).toBe("negative");
    expect(balanceTone(49_999)).toBe("warning");
    expect(balanceTone(50_000)).toBe("positive");
    expect(heroText(facts()).headline).toBe("Your lowest point is $340, in March 2028.");
    expect(heroText(facts({ lowestBalance: -34_000 })).headline).toBe(
      "You dip to -$340 in March 2028.",
    );
  });

  it("summarises from facts only", () => {
    expect(summarySentence(facts())).toBe(
      "Your money lasts the whole plan. You end May 2028 with $1,200.",
    );
    expect(
      summarySentence(
        facts({
          monthsBelowZero: 2,
          firstMonthBelowZero: "2028-02",
          refunds: [
            { month: "2028-05", amount: 150_000 },
            { month: "2029-05", amount: -5_000 },
          ],
        }),
      ),
    ).toBe(
      "You're below $0 for 2 months, starting February 2028. You end May 2028 with $1,200. Tax refunds add about $1,500.",
    );
    expect(summarySentence(facts({ monthsBelowZero: 1, firstMonthBelowZero: "2028-02" }))).toMatch(
      /1 month,/,
    );
  });
});
