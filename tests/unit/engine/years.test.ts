import { describe, expect, it } from "vitest";
import { runPlan } from "@/engine/plan";
import { parsePlan, type PlanInput } from "@/engine/schema";
import { workTermMonthly } from "@/engine/take-home";
import { groupOf, yearSummaries } from "@/engine/years";
import { basePlan } from "./fixtures";

const summaries = (input: PlanInput) => yearSummaries(runPlan(parsePlan(input)).cashflow);

describe("yearSummaries", () => {
  const { cashflow } = runPlan(parsePlan(basePlan()));
  const years = yearSummaries(cashflow);

  it("cuts the plan into calendar years, leaving out months after the last term", () => {
    expect(years.map((y) => y.year)).toEqual([2027]);
    expect(years[0]!.months.every((m) => m.kind !== "after")).toBe(true);
    expect(cashflow.months.some((m) => m.kind === "after")).toBe(true);
  });

  it("lists the refunds that land after the plan on the last year", () => {
    const later = years[0]!.later;
    expect(later.length).toBeGreaterThan(0);
    const refunds = cashflow.months.filter((m) => m.kind === "after" && m.net !== 0);
    expect(later.map((l) => l.amount)).toEqual(refunds.map((m) => m.net));
  });

  it("chains balances across years: each year starts where the last ended", () => {
    const ys = summaries({
      ...basePlan(),
      terms: [
        ...basePlan().terms,
        {
          kind: "work",
          id: "w2",
          startMonth: "2028-01",
          lengthMonths: 4,
          province: "ON",
          pay: { type: "hourly", amount: 2_500, hoursPerWeek: 40, frequency: "biweekly" },
          monthlyRent: 90_000,
        },
      ],
    });
    expect(ys.map((y) => y.year)).toEqual([2027, 2028]);
    expect(ys[0]!.startBalance).toBe(300_000);
    expect(ys[1]!.startBalance).toBe(ys[0]!.endBalance);
  });

  it("start + in − out = end, with pay counted after tax", () => {
    for (const y of years) {
      expect(y.startBalance + y.moneyIn - y.moneyOut).toBe(y.endBalance);
      expect(y.moneyIn).toBe(y.moneyInBy.reduce((a, g) => a + g.amount, 0));
    }
    const pay = years[0]!.moneyInBy.find((g) => g.group === "pay")!.amount;
    const gross = cashflow.months.flatMap((m) => m.items).filter((i) => i.category === "pay");
    expect(pay).toBeLessThan(gross.reduce((a, i) => a + i.amount, 0));
    expect(years[0]!.moneyOutBy.map((g) => g.group)).not.toContain("withholding");
  });

  it("groups money out into tuition, housing and living", () => {
    const groups = Object.fromEntries(years[0]!.moneyOutBy.map((g) => [g.group, g.amount]));
    expect(groups.tuition).toBe(900_000);
    expect(groups.housing).toBe(90_000 * 8 + 120_000 * 4);
    expect(groups.living).toBe(50_000 * 12);
  });

  it("tracks student loans owed as they arrive", () => {
    const base = basePlan();
    const ys = summaries({
      ...base,
      terms: base.terms.map((t) => (t.kind === "study" ? { ...t, aidLoan: 300_000 } : t)),
    });
    expect(ys[0]!.loansOwed).toBe(600_000);
    expect(ys[0]!.moneyInBy.find((g) => g.group === "loans")!.amount).toBe(600_000);
  });

  it("counts school and work months and finds the lowest month", () => {
    const y = years[0]!;
    expect(y.studyMonths).toBe(8);
    expect(y.workMonths).toBe(4);
    expect(y.lowest.balance).toBe(Math.min(...y.months.map((m) => m.balance)));
  });

  it("handles a negative year and an empty plan", () => {
    expect(summaries(basePlan({ startingBalance: 0 }))[0]!.lowest.balance).toBeLessThan(0);
    expect(yearSummaries({ months: [] })).toEqual([]);
  });
});

describe("groupOf", () => {
  it("puts a balance owing on the money-out side", () => {
    expect(groupOf({ category: "refund", amount: -5_000 })).toEqual({
      side: "out",
      group: "tax-owing",
    });
    expect(groupOf({ category: "refund", amount: 5_000 })).toEqual({ side: "in", group: "refund" });
    expect(groupOf({ category: "one-time", amount: -1 }).side).toBe("out");
  });
});

describe("workTermMonthly", () => {
  it("gives average gross and take-home a month", () => {
    const plan = parsePlan(basePlan());
    const m = workTermMonthly(plan, runPlan(plan).tax).w1!;
    // $25 × 40 h × 17 weeks over 4 months.
    expect(m.grossPerMonth).toBe(Math.round((2_500 * 40 * 17) / 4));
    expect(m.takeHomePerMonth).toBeLessThan(m.grossPerMonth);
    expect(m.takeHomePerMonth).toBeGreaterThan(m.grossPerMonth * 0.7);
  });
});
