import { describe, expect, it } from "vitest";
import { NO_WITHHOLDING, runCashflow } from "@/engine/cashflow";
import { computeFacts, FactsError } from "@/engine/facts";
import { parsePlan, type PlanInput } from "@/engine/schema";
import { basePlan } from "./fixtures";

const factsFor = (input: PlanInput) =>
  computeFacts(runCashflow(parsePlan(input), { withholding: NO_WITHHOLDING }));

describe("computeFacts", () => {
  it("finds the lowest balance and when it happens", () => {
    const f = factsFor(basePlan());
    // Jan: 3000 - 4500 - 900 - 500 = -2900; Feb-Apr each -1400 → Apr is the low point.
    expect(f.lowestBalanceMonth).toBe("2027-04");
    expect(f.lowestBalance).toBe(300_000 - 450_000 - 4 * 140_000);
    expect(f.firstMonthBelowZero).toBe("2027-01");
    expect(f.monthsBelowZero).toBeGreaterThan(0);
  });

  it("reports start, end and totals", () => {
    const f = factsFor(basePlan());
    expect(f.startMonth).toBe("2027-01");
    expect(f.endingMonth).toBe("2027-12");
    expect(f.startingBalance).toBe(300_000);
    expect(f.endingBalance).toBe(f.startingBalance + f.totalMoneyIn - f.totalMoneyOut);
  });

  it("names the biggest cost category", () => {
    const f = factsFor(basePlan());
    // Rent: 4 × 900 + 4 × 1200 + 4 × 900 = 12,000 beats tuition 9,000 and living 6,000.
    expect(f.biggestCost).toEqual({ category: "rent", amount: 1_200_000 });
  });

  it("has no months below zero when money never runs out", () => {
    const f = factsFor(basePlan({ startingBalance: 5_000_000 }));
    expect(f.monthsBelowZero).toBe(0);
    expect(f.firstMonthBelowZero).toBeNull();
  });

  it("picks the earliest month when the lowest balance ties", () => {
    const f = factsFor(
      basePlan({
        startingBalance: 0,
        defaults: { monthlyRent: 0, monthlyLiving: 0 },
        terms: [
          {
            kind: "study",
            id: "s",
            startMonth: "2027-01",
            lengthMonths: 4,
            monthlyRent: 0,
            monthlyLiving: 0,
          },
        ],
      }),
    );
    expect(f.lowestBalanceMonth).toBe("2027-01");
    expect(f.biggestCost).toBeNull();
  });

  it("lists refunds", () => {
    const result = runCashflow(parsePlan(basePlan()), {
      withholding: NO_WITHHOLDING,
      extraItems: [{ month: "2027-11", amount: 50_000, category: "refund" }],
    });
    expect(computeFacts(result).refunds).toEqual([{ month: "2027-11", amount: 50_000 }]);
  });

  it("refuses an empty result", () => {
    expect(() => computeFacts({ startingBalance: 0, months: [], pay: [] })).toThrow(FactsError);
  });
});
