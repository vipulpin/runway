import { describe, expect, it } from "vitest";
import { runPlan } from "@/engine/plan";
import { parsePlan } from "@/engine/schema";
import { yearSummaries } from "@/engine/years";
import { basePlan } from "./fixtures";

describe("yearSummaries", () => {
  const { cashflow } = runPlan(parsePlan(basePlan()));
  const years = yearSummaries(cashflow);

  it("cuts the plan into calendar years in order", () => {
    expect(years.map((y) => y.year)).toEqual([
      ...new Set(cashflow.months.map((m) => +m.month.slice(0, 4))),
    ]);
    expect(years[0]!.months[0]!.month).toBe("2027-01");
  });

  it("chains balances: each year starts where the last ended", () => {
    expect(years[0]!.startBalance).toBe(300_000);
    for (let i = 1; i < years.length; i++) {
      expect(years[i]!.startBalance).toBe(years[i - 1]!.endBalance);
    }
  });

  it("start + in − out = end", () => {
    for (const y of years) expect(y.startBalance + y.moneyIn - y.moneyOut).toBe(y.endBalance);
  });

  it("counts school and work months and finds the lowest month", () => {
    const y = years[0]!;
    expect(y.studyMonths).toBe(8);
    expect(y.workMonths).toBe(4);
    const min = Math.min(...y.months.map((m) => m.balance));
    expect(y.lowest.balance).toBe(min);
  });

  it("handles a negative balance year", () => {
    const poor = yearSummaries(runPlan(parsePlan(basePlan({ startingBalance: 0 }))).cashflow);
    expect(poor[0]!.lowest.balance).toBeLessThan(0);
  });

  it("is empty with no months", () => {
    expect(yearSummaries({ months: [] })).toEqual([]);
  });
});
