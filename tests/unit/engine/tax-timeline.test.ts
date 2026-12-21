import { describe, expect, it } from "vitest";
import { runPlan } from "@/engine/plan";
import { parsePlan, type PlanInput } from "@/engine/schema";
import { nextBusinessDay, taxTimeline } from "@/engine/tax/timeline";
import { basePlan } from "./fixtures";

const pay = {
  type: "hourly" as const,
  amount: 2_500,
  hoursPerWeek: 40,
  frequency: "biweekly" as const,
};

function timeline(input: PlanInput, year: number) {
  const plan = parsePlan(input);
  return taxTimeline(plan, runPlan(plan).tax, year);
}

describe("nextBusinessDay", () => {
  it("keeps a weekday", () => {
    expect(nextBusinessDay(2027, 4, 30)).toBe("2027-04-30"); // Friday
  });
  it("moves Saturday and Sunday to Monday", () => {
    expect(nextBusinessDay(2028, 4, 30)).toBe("2028-05-01"); // Sunday
    expect(nextBusinessDay(2033, 4, 30)).toBe("2033-05-02"); // Saturday
  });
});

describe("taxTimeline", () => {
  it("lists the dates for the year after the work term", () => {
    const t = timeline(basePlan(), 2027)!;
    expect(t.yearEnds).toBe("2027-12-31");
    expect(t.slipsBy).toBe("2028-02-29"); // leap year
    expect(t.filingOpens).toBe("2028-02");
    expect(t.deadline).toBe("2028-05-01"); // April 30, 2028 is a Sunday
    expect(t.planMonth).toBe("2028-05");
  });

  it("splits a work term's pay into tax, CPP, EI and take-home that add up", () => {
    const plan = parsePlan(basePlan());
    const result = runPlan(plan);
    const t = taxTimeline(plan, result.tax, 2027)!;
    expect(t.workTerms).toHaveLength(1);
    const w = t.workTerms[0]!;
    expect(w.termId).toBe("w1");
    expect(w.from).toBe("2027-05");
    expect(w.to).toBe("2027-08");
    expect(w.pay).toBeGreaterThan(0);
    expect(w.incomeTax + w.cpp + w.ei + w.takeHome).toBe(w.pay);
    const p = w.percent;
    expect(p.incomeTax + p.cpp + p.ei + p.takeHome).toBe(100);
    expect(p.takeHome).toBeGreaterThan(70);
    expect(t.refund).toBe(result.tax.years.find((y) => y.year === 2027)!.refund);
  });

  it("returns null for a year with no tax result", () => {
    expect(timeline(basePlan(), 2040)).toBeNull();
  });

  it("has no work terms in a study-only year", () => {
    const input = basePlan({
      terms: [
        {
          kind: "study",
          id: "s1",
          startMonth: "2027-01",
          lengthMonths: 4,
          tuition: 450_000,
          monthlyRent: 90_000,
        },
      ],
    });
    const t = timeline(input, 2027);
    if (t) expect(t.workTerms).toEqual([]);
  });

  it("shows two work terms in one year separately", () => {
    const input = basePlan({
      terms: [
        {
          kind: "work",
          id: "a",
          startMonth: "2027-01",
          lengthMonths: 4,
          province: "ON",
          pay,
          monthlyRent: 90_000,
        },
        {
          kind: "study",
          id: "s",
          startMonth: "2027-05",
          lengthMonths: 4,
          tuition: 450_000,
          monthlyRent: 90_000,
        },
        {
          kind: "work",
          id: "b",
          startMonth: "2027-09",
          lengthMonths: 4,
          province: "ON",
          pay,
          monthlyRent: 90_000,
        },
      ],
    });
    const t = timeline(input, 2027)!;
    expect(t.workTerms.map((w) => w.termId)).toEqual(["a", "b"]);
  });

  it("splits a 12-month work term across two tax years", () => {
    const input = basePlan({
      terms: [
        {
          kind: "work",
          id: "long",
          startMonth: "2027-09",
          lengthMonths: 12,
          province: "ON",
          pay,
          monthlyRent: 90_000,
        },
      ],
    });
    const first = timeline(input, 2027)!.workTerms[0]!;
    const second = timeline(input, 2028)!.workTerms[0]!;
    expect([first.from, first.to]).toEqual(["2027-09", "2027-12"]);
    expect([second.from, second.to]).toEqual(["2028-01", "2028-08"]);
  });

  it("follows the plan's refund month", () => {
    const t = timeline(basePlan({ refundMonth: 6 }), 2027)!;
    expect(t.planMonth).toBe("2028-06");
  });
});
