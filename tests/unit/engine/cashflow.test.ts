import { describe, expect, it } from "vitest";
import { CashflowError, NO_WITHHOLDING, runCashflow, type WithholdingFn } from "@/engine/cashflow";
import { multiply, sum } from "@/engine/money";
import { parsePlan, type PlanInput } from "@/engine/schema";
import { basePlan } from "./fixtures";

const run = (input: PlanInput, withholding: WithholdingFn = NO_WITHHOLDING) =>
  runCashflow(parsePlan(input), { withholding });

/** A stand-in for real tax withholding (Phase 2): a flat 20% of each month's gross pay. */
const flat20: WithholdingFn = ({ pay }) =>
  pay.months.map((m) => ({ month: m.month, amount: multiply(m.gross, 0.2) }));

describe("runCashflow", () => {
  it("covers every month from the first term to the last, in order", () => {
    const { months } = run(basePlan());
    expect(months).toHaveLength(12);
    expect(months[0]?.month).toBe("2027-01");
    expect(months.at(-1)?.month).toBe("2027-12");
    expect(months.map((m) => m.kind)).toEqual([
      ...Array(4).fill("study"),
      ...Array(4).fill("work"),
      ...Array(4).fill("study"),
    ]);
  });

  it("charges tuition in a study term's first month, plus rent and living every month", () => {
    const [jan, feb] = run(basePlan()).months;
    expect(jan?.moneyOut).toBe(450_000 + 90_000 + 50_000);
    expect(feb?.moneyOut).toBe(90_000 + 50_000);
    expect(jan?.balance).toBe(300_000 - 590_000); // goes negative: $-2,900
  });

  it("can spread tuition across the term instead", () => {
    const input = basePlan();
    input.terms[0] = {
      ...input.terms[0]!,
      tuitionTiming: "spread",
    } as (typeof input.terms)[number];
    const tuition = run(input)
      .months.slice(0, 4)
      .map((m) => m.items.find((i) => i.category === "tuition")?.amount);
    expect(tuition).toEqual([-112_500, -112_500, -112_500, -112_500]);
  });

  it("balance is the running total, and money is conserved to the cent", () => {
    const result = run(basePlan(), flat20);
    const totalNet = sum(result.months.map((m) => m.net));
    expect(result.months.at(-1)?.balance).toBe(result.startingBalance + totalNet);
    for (const m of result.months) {
      expect(m.net).toBe(sum(m.items.map((i) => i.amount)));
    }
  });

  it("takes withholding off pay", () => {
    const noTax = run(basePlan()).months.at(-1)?.balance ?? 0;
    const taxed = run(basePlan(), flat20).months.at(-1)?.balance ?? 0;
    // Rounded each month, like real payroll rounds each paycheque, so compare to the monthly sum.
    const pay = run(basePlan()).pay[0]!;
    const expected = sum(pay.months.map((m) => multiply(m.gross, 0.2)));
    expect(noTax - taxed).toBe(expected);
    expect(Math.abs(expected - 340_000)).toBeLessThanOrEqual(pay.months.length); // ≈ 20% of $17,000
  });

  it("rejects withholding dated outside the work term", () => {
    const bad: WithholdingFn = () => [{ month: "2030-01", amount: 1 }];
    expect(() => run(basePlan(), bad)).toThrow(CashflowError);
  });

  it("handles zero income: a study-only plan just goes down", () => {
    const input = basePlan({ terms: [basePlan().terms[0]!] });
    const { months } = run(input);
    expect(months.every((m) => m.moneyIn === 0)).toBe(true);
    expect(months.at(-1)?.balance).toBe(300_000 - 450_000 - 4 * 140_000);
  });

  it("handles an 8-month work term spanning New Year", () => {
    const input = basePlan({
      terms: [
        {
          kind: "work",
          id: "w8",
          startMonth: "2027-09",
          lengthMonths: 8,
          province: "AB",
          pay: { amount: 2_500, hoursPerWeek: 40 },
          monthlyRent: 100_000,
        },
      ],
    });
    const { months, pay } = run(input);
    expect(months.map((m) => m.month)).toContain("2028-04");
    expect(pay[0]?.grossTotal).toBe(2_500 * 40 * 35);
    expect(sum(months.map((m) => m.items.find((i) => i.category === "pay")?.amount ?? 0))).toBe(
      pay[0]?.grossTotal,
    );
  });

  it("handles a 12-month work term", () => {
    const input = basePlan({
      terms: [
        { ...(basePlan().terms[1] as object), lengthMonths: 12 } as PlanInput["terms"][number],
      ],
    });
    expect(run(input).months).toHaveLength(12);
  });

  it("handles two work terms in one calendar year", () => {
    const work = basePlan().terms[1]!;
    const input = basePlan({
      terms: [
        { ...work, id: "w1", startMonth: "2027-01" } as PlanInput["terms"][number],
        { ...work, id: "w2", startMonth: "2027-05" } as PlanInput["terms"][number],
      ],
    });
    const { pay } = run(input);
    expect(pay.map((p) => p.termId)).toEqual(["w1", "w2"]);
  });

  it("fills a gap between terms with default rent and living costs", () => {
    const input = basePlan();
    input.terms[2] = { ...input.terms[2]!, startMonth: "2027-10" } as (typeof input.terms)[number];
    const sep = run(input).months.find((m) => m.month === "2027-09");
    expect(sep?.kind).toBe("gap");
    expect(sep?.moneyOut).toBe(90_000 + 50_000);
  });

  it("charges double rent when keeping the study-city lease", () => {
    const input = basePlan();
    input.terms[1] = { ...input.terms[1]!, keepStudyLease: true } as (typeof input.terms)[number];
    const may = run(input).months.find((m) => m.month === "2027-05");
    expect(may?.items.find((i) => i.category === "rent")?.amount).toBe(-120_000);
    // Lease rent defaults to the previous study term's rent ($900).
    expect(may?.items.find((i) => i.category === "study-lease")?.amount).toBe(-90_000);
  });

  it("adds bonus, relocation, stipend and moving cost to the right months", () => {
    const input = basePlan();
    input.terms[1] = {
      ...input.terms[1]!,
      signingBonus: 100_000,
      relocation: 50_000,
      housingStipendMonthly: 20_000,
      movingCost: 30_000,
    } as (typeof input.terms)[number];
    const [may, jun] = run(input).months.slice(4, 6);
    const cats = (m: typeof may) => m?.items.map((i) => i.category) ?? [];
    expect(cats(may)).toEqual(expect.arrayContaining(["bonus", "relocation", "stipend", "moving"]));
    expect(cats(jun)).not.toContain("bonus");
    expect(cats(jun)).toContain("stipend");
  });

  it("adds scholarships, student aid and part-time income in a study term", () => {
    const input = basePlan();
    input.terms[0] = {
      ...input.terms[0]!,
      scholarships: 100_000,
      studentAid: 200_000,
      partTimeIncomeMonthly: 40_000,
    } as (typeof input.terms)[number];
    const [jan, feb] = run(input).months;
    expect(jan?.moneyIn).toBe(100_000 + 200_000 + 40_000);
    expect(feb?.moneyIn).toBe(40_000);
  });

  it("includes one-time items and extra items such as refunds", () => {
    const input = basePlan({
      oneTimeItems: [{ id: "laptop", month: "2027-02", amount: -150_000, label: "Laptop" }],
    });
    const result = runCashflow(parsePlan(input), {
      withholding: NO_WITHHOLDING,
      extraItems: [
        { month: "2027-10", amount: 80_000, category: "refund", label: "2026 tax refund" },
      ],
    });
    expect(result.months[1]?.items).toContainEqual({
      category: "one-time",
      amount: -150_000,
      label: "Laptop",
    });
    expect(result.months[9]?.items).toContainEqual({
      category: "refund",
      amount: 80_000,
      label: "2026 tax refund",
    });
  });

  it("extends the timeline for a refund that lands after the last term", () => {
    const result = runCashflow(parsePlan(basePlan()), {
      withholding: NO_WITHHOLDING,
      extraItems: [{ month: "2028-05", amount: 80_000, category: "refund" }],
    });
    const after = result.months.filter((m) => m.kind === "after");
    expect(after.map((m) => m.month)).toEqual([
      "2028-01",
      "2028-02",
      "2028-03",
      "2028-04",
      "2028-05",
    ]);
    expect(after.slice(0, 4).every((m) => m.net === 0)).toBe(true);
    expect(after.at(-1)?.moneyIn).toBe(80_000);
  });

  it("rejects items before the plan starts", () => {
    const input = basePlan({
      oneTimeItems: [{ id: "x", month: "2026-01", amount: -1, label: "Too early" }],
    });
    expect(() => run(input)).toThrow(CashflowError);
  });

  it("uses vacation pay rates from the caller when pay doesn't include it", () => {
    const input = basePlan();
    input.terms[1] = {
      ...input.terms[1]!,
      vacationPayIncluded: false,
    } as (typeof input.terms)[number];
    const result = runCashflow(parsePlan(input), {
      withholding: NO_WITHHOLDING,
      vacationPayRate: (province) => (province === "ON" ? 0.04 : 0),
    });
    expect(result.pay[0]?.grossTotal).toBe(1_768_000);
  });

  it("is pure: same input, same output, input untouched", () => {
    const plan = parsePlan(basePlan());
    const before = structuredClone(plan);
    expect(runCashflow(plan, { withholding: flat20 })).toEqual(
      runCashflow(plan, { withholding: flat20 }),
    );
    expect(plan).toEqual(before);
  });
});
