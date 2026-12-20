import { describe, expect, it } from "vitest";
import { sum } from "@/engine/money";
import { defaultWeeks, workTermPay } from "@/engine/pay";
import { parsePlan, type WorkTerm } from "@/engine/schema";
import { basePlan } from "./fixtures";

function workTerm(
  patch: Partial<WorkTerm> = {},
  payPatch: Partial<WorkTerm["pay"]> = {},
): WorkTerm {
  const plan = parsePlan(basePlan());
  const term = plan.terms[1] as WorkTerm;
  return { ...term, ...patch, pay: { ...term.pay, ...payPatch } };
}

describe("defaultWeeks", () => {
  it.each([
    [4, 17],
    [8, 35],
    [12, 52],
    [16, 69],
  ])("%s months → %s weeks", (months, weeks) => {
    expect(defaultWeeks(months)).toBe(weeks);
  });
});

describe("workTermPay", () => {
  it("hourly: rate × hours × weeks, split into pay periods that add up exactly", () => {
    const pay = workTermPay(workTerm()); // $25/h × 40 h × 17 weeks
    expect(pay.grossTotal).toBe(1_700_000); // $17,000
    expect(pay.periodsPerYear).toBe(26);
    expect(pay.periodGross).toHaveLength(9); // 17 weeks biweekly ≈ 8.5 → 9 pays
    expect(sum(pay.periodGross)).toBe(pay.grossTotal);
    expect(sum(pay.months.map((m) => m.gross))).toBe(pay.grossTotal);
    expect(pay.months.map((m) => m.periods)).toEqual([2, 2, 2, 3]);
  });

  it("salary: prorated by weeks worked", () => {
    const pay = workTermPay(workTerm({}, { type: "salary", amount: 5_200_000 })); // $52,000/yr
    expect(pay.grossTotal).toBe(1_700_000); // 17/52 of a year
  });

  it.each(["weekly", "semimonthly", "monthly"] as const)(
    "%s pay still adds up exactly",
    (frequency) => {
      const pay = workTermPay(workTerm({}, { frequency }));
      expect(sum(pay.periodGross)).toBe(pay.grossTotal);
      expect(sum(pay.months.map((m) => m.periods))).toBe(pay.periodGross.length);
    },
  );

  it("8- and 12-month terms span the right months", () => {
    const eight = workTermPay(workTerm({ startMonth: "2027-09", lengthMonths: 8 }));
    expect(eight.months).toHaveLength(8);
    expect(eight.months.at(-1)?.month).toBe("2028-04"); // spans New Year
    expect(eight.weeks).toBe(35);
    const twelve = workTermPay(workTerm({ lengthMonths: 12 }));
    expect(twelve.grossTotal).toBe(5_200_000); // a full year at $25 × 40
  });

  it("uses weeksWorked when the user gives it", () => {
    expect(workTermPay(workTerm({ weeksWorked: 16 })).grossTotal).toBe(1_600_000);
  });

  it("adds vacation pay only when it isn't already included", () => {
    expect(workTermPay(workTerm(), 0.04).grossTotal).toBe(1_700_000);
    expect(workTermPay(workTerm({ vacationPayIncluded: false }), 0.04).grossTotal).toBe(1_768_000);
  });

  it("puts signing bonus and relocation in the first month", () => {
    const pay = workTermPay(workTerm({ signingBonus: 100_000, relocation: 50_000 }));
    expect(pay.lumpSums).toEqual([
      { month: "2027-05", amount: 100_000, kind: "bonus" },
      { month: "2027-05", amount: 50_000, kind: "relocation" },
    ]);
  });

  it("handles zero pay (e.g. an unpaid placement)", () => {
    const pay = workTermPay(workTerm({}, { amount: 0 }));
    expect(pay.grossTotal).toBe(0);
    expect(pay.months.every((m) => m.gross === 0)).toBe(true);
  });
});
