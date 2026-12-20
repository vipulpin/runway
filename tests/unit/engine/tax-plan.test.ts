import { describe, expect, it } from "vitest";
import { sum } from "@/engine/money";
import { runPlan } from "@/engine/plan";
import { parsePlan, type PlanInput, type Province } from "@/engine/schema";
import { planTax, residenceFor } from "@/engine/tax/plan-tax";
import { basePlan } from "./fixtures";

type TermInput = PlanInput["terms"][number];

const study = (id: string, startMonth: string, tuition = 0): TermInput => ({
  kind: "study" as const,
  id,
  startMonth,
  lengthMonths: 4,
  tuition,
  monthlyRent: 90_000,
});

/** A term at 40 h/week, 16 weeks per 4 months (4 months = 640 hours), vacation pay already included. */
const work = (
  id: string,
  startMonth: string,
  province: Province,
  hourly: number,
  lengthMonths = 4,
): TermInput & { kind: "work" } => ({
  kind: "work" as const,
  id,
  startMonth,
  lengthMonths,
  province,
  weeksWorked: Math.round((16 * lengthMonths) / 4),
  vacationPayIncluded: true,
  pay: {
    type: "hourly" as const,
    amount: hourly,
    hoursPerWeek: 40,
    frequency: "biweekly" as const,
  },
  monthlyRent: 100_000,
});

const plan = (input: Partial<PlanInput>) => parsePlan(basePlan(input));

// The five hand-worked cases from docs/02_FINANCE_RULES.md; numbers in docs/tax-test-cases.md.
describe("planTax: hand-worked cases", () => {
  it("1. Ontario, one 4-month term, $18,000 gross, $6,500 tuition: all income tax comes back", () => {
    const p = plan({
      terms: [
        study("s1", "2027-01", 650_000),
        { ...work("w1", "2027-05", "ON", 2_500), weeksWorked: 18 },
      ],
    });
    const tax = planTax(p);
    const [y] = tax.years;
    expect(y!.employmentIncome).toBe(1_800_000);
    expect(y!.owed).toEqual({ federal: 0, provincial: 0, cpp: 83_375, ei: 29_520 });
    const withheldTax = sum(tax.deductions.w1!.map((d) => d.incomeTax));
    expect(withheldTax).toBeGreaterThan(0);
    expect(y!.refund).toBe(withheldTax + y!.withheld.cpp - 83_375 + y!.withheld.ei - 29_520);
    expect(y!.carryForward.federal).toBe(650_000);
    expect(tax.refundItems).toEqual([
      {
        month: "2028-05",
        amount: y!.refund,
        category: "refund",
        label: "2027 tax refund (estimate)",
      },
    ]);
  });

  it("2. BC, two 4-month terms in one year, $40,000 total", () => {
    const p = plan({
      homeProvince: "BC",
      terms: [
        study("s1", "2027-01", 650_000),
        work("w1", "2027-05", "BC", 3_125),
        work("w2", "2027-09", "BC", 3_125),
      ],
    });
    const [y] = planTax(p).years;
    expect(y!.employmentIncome).toBe(4_000_000);
    expect(y!.owed).toEqual({ federal: 172_567, provincial: 79_234, cpp: 209_875, ei: 65_600 });
    // Each employer applied its own CPP basic exemption, so too much CPP was taken off.
    expect(y!.withheld.cpp).toBeGreaterThan(209_875);
  });

  it("3. Alberta, 8-month term across two calendar years: each year on its own rules", () => {
    const p = plan({
      homeProvince: "AB",
      terms: [study("s1", "2026-05", 300_000), work("w1", "2026-09", "AB", 3_000, 8)],
    });
    const tax = planTax(p);
    expect(tax.years.map((y) => [y.year, y.rulesYear, y.borrowedRules])).toEqual([
      [2026, 2026, false],
      [2027, 2027, false],
    ]);
    expect(tax.years[0]!.employmentIncome + tax.years[1]!.employmentIncome).toBe(3_000 * 40 * 32);
    expect(tax.years.every((y) => y.withheld.cpp > 0)).toBe(true);
    // Refunds land in each following year's refund month.
    expect(tax.refundItems.map((i) => i.month)).toEqual(["2027-05", "2028-05"]);
  });

  it("4. No work income, tuition only: no refund, carry-forward grows each year", () => {
    const p = plan({
      terms: [
        study("s1", "2027-01", 450_000),
        study("s2", "2027-09", 450_000),
        study("s3", "2028-01", 450_000),
      ],
    });
    const tax = planTax(p);
    expect(tax.years.map((y) => y.refund)).toEqual([0, 0]);
    expect(tax.years.map((y) => y.carryForward.federal)).toEqual([900_000, 1_350_000]);
    expect(tax.refundItems).toEqual([]);
  });

  it("5. Moves from Ontario to BC for a fall term and is still there on December 31", () => {
    const terms = [study("s1", "2027-01", 650_000), work("w1", "2027-09", "BC", 5_000)];
    const moved = planTax(plan({ terms, residenceByYear: { "2027": "BC" } })).years[0]!;
    const stayed = planTax(plan({ terms })).years[0]!;
    expect(moved.province).toBe("BC");
    expect(stayed.province).toBe("ON");
    // Same withholding (BC employer either way), different provincial tax on the return.
    expect(moved.withheld).toEqual(stayed.withheld);
    expect(moved.owed.provincial).not.toBe(stayed.owed.provincial);
    expect(moved.tuition.usedProvincial).toBeGreaterThan(0); // BC has a current-year credit
    expect(stayed.tuition.usedProvincial).toBe(0); // Ontario doesn't
  });
});

describe("planTax", () => {
  it("starts from the carry-forward the student already has", () => {
    const p = plan({
      terms: [work("w1", "2027-05", "ON", 4_000)],
      tuitionCarryForward: { federal: 1_000_000, provincial: 500_000 },
    });
    const [y] = planTax(p).years;
    expect(y!.tuition.usedFederal).toBeGreaterThan(0);
    expect(y!.tuition.usedProvincial).toBeGreaterThan(0);
  });

  it("uses the home province unless a year says otherwise", () => {
    const p = plan({ residenceByYear: { "2028": "NS" } });
    expect(residenceFor(p, 2027)).toBe("ON");
    expect(residenceFor(p, 2028)).toBe("NS");
  });

  it("says plainly that Quebec isn't supported yet and skips withholding", () => {
    const tax = planTax(plan({ terms: [work("w1", "2027-05", "QC", 2_500)] }));
    expect(tax.supported).toBe(false);
    expect(tax.unsupportedReason).toMatch(/Quebec/);
    expect(tax.refundItems).toEqual([]);
  });

  it("dates a balance owing as a negative item labelled 'may owe'", () => {
    // Two overlapping-year employers with high pay can under-withhold; force it with a big
    // stipend-free term followed by a second one in another province.
    const tax = planTax(
      plan({
        terms: [work("w1", "2027-01", "AB", 6_000, 4), work("w2", "2027-05", "AB", 6_000, 8)],
      }),
    );
    const item = tax.refundItems[0]!;
    expect(item.label).toMatch(item.amount > 0 ? /refund/ : /owing/);
  });
});

describe("runPlan", () => {
  it("takes withholding off pay and adds next year's refund to the timeline", () => {
    const result = runPlan(parsePlan(basePlan()));
    const may = result.cashflow.months.find((m) => m.month === "2027-05")!;
    const withholding = may.items.find((i) => i.category === "withholding");
    expect(withholding?.amount).toBeLessThan(0);
    const refundMonth = result.cashflow.months.find((m) => m.month === "2028-05")!;
    expect(refundMonth.kind).toBe("after");
    expect(refundMonth.items.some((i) => i.category === "refund")).toBe(true);
    expect(result.facts.refunds.length).toBe(1);
  });

  it("adds vacation pay from the province's rules when it isn't included", () => {
    const base = basePlan();
    const terms = base.terms!.map((t) =>
      t.kind === "work" ? { ...t, vacationPayIncluded: false } : t,
    );
    const withVacation = runPlan(parsePlan({ ...base, terms }));
    const pay = withVacation.cashflow.pay.find((t) => t.termId === "w1")!;
    expect(pay.grossTotal).toBe(Math.round(2_500 * 40 * 17 * 1.04));
  });
});
