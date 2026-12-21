import { describe, expect, it } from "vitest";
import { runPlan } from "@/engine/plan";
import { OSAP_REPAYMENT } from "@/engine/rules/student-aid";
import { parsePlan, type PlanInput } from "@/engine/schema";
import { monthlyPayment, studentDebt } from "@/engine/student-debt";
import { basePlan } from "./fixtures";

function withAid(overrides: Partial<PlanInput> = {}, grant = 200_000, loan = 300_000): PlanInput {
  const base = basePlan(overrides);
  return {
    ...base,
    terms: base.terms.map((t) =>
      t.kind === "study" ? { ...t, aidGrant: grant, aidLoan: loan } : t,
    ),
  };
}

describe("monthlyPayment", () => {
  it("splits an interest-free loan evenly, rounding up", () => {
    expect(monthlyPayment(114_000, 0, 114)).toBe(1_000);
    expect(monthlyPayment(100, 0, 3)).toBe(34);
  });
  it("matches the standard annuity formula", () => {
    // $10,000 at 6% over 10 years is $111.02 a month.
    expect(monthlyPayment(1_000_000, 6, 120)).toBe(11_103);
  });
  it("is zero for nothing owed", () => {
    expect(monthlyPayment(0, 6, 114)).toBe(0);
    expect(monthlyPayment(-5, 6, 114)).toBe(0);
  });
});

describe("studentDebt", () => {
  it("adds up grants and loans across study terms", () => {
    const d = studentDebt(parsePlan(withAid()));
    expect(d.terms).toHaveLength(2);
    expect(d.grants).toBe(400_000);
    expect(d.loans).toBe(600_000);
  });

  it("starts repayment six months after the last study term", () => {
    const r = studentDebt(parsePlan(withAid())).repayment!;
    expect(r.leftSchool).toBe("2028-01"); // last study term is Sep–Dec 2027
    expect(r.firstPayment).toBe("2028-07");
    expect(r.months).toBe(OSAP_REPAYMENT.repaymentMonths);
  });

  it("charges Ontario interest in the grace period, and none on the Canada part", () => {
    const r = studentDebt(parsePlan({ ...withAid(), ontarioLoanShare: 0.5 })).repayment!;
    expect(r.ontarioPrincipal).toBe(300_000);
    expect(r.canadaPrincipal).toBe(300_000);
    const rate = OSAP_REPAYMENT.primeRatePercent + OSAP_REPAYMENT.ontarioSpreadPercent;
    expect(r.ontarioRatePercent).toBeCloseTo(rate);
    expect(r.graceInterest).toBe(Math.round(300_000 * (rate / 100) * 0.5));
    expect(r.totalInterest).toBeGreaterThan(r.graceInterest);
    expect(r.splitIsTyped).toBe(true);
  });

  it("an all-Canada loan has no interest beyond rounding", () => {
    const r = studentDebt(parsePlan({ ...withAid(), ontarioLoanShare: 0 })).repayment!;
    expect(r.graceInterest).toBe(0);
    expect(r.totalInterest).toBeLessThan(r.months);
  });

  it("labels the default split as an estimate", () => {
    const r = studentDebt(parsePlan(withAid())).repayment!;
    expect(r.splitIsTyped).toBe(false);
    expect(r.splitVerified).toBe(false);
  });

  it("has no repayment with grants only", () => {
    const d = studentDebt(parsePlan(withAid({}, 200_000, 0)));
    expect(d.grants).toBe(400_000);
    expect(d.repayment).toBeNull();
  });

  it("doesn't estimate repayment outside Ontario", () => {
    const d = studentDebt(parsePlan(withAid({ homeProvince: "BC" })));
    expect(d.loans).toBe(600_000);
    expect(d.repayment).toBeNull();
  });

  it("is empty with no aid", () => {
    const d = studentDebt(parsePlan(basePlan()));
    expect(d).toMatchObject({ grants: 0, loans: 0, repayment: null, terms: [] });
  });

  it("puts grants and loans into the first month of each study term", () => {
    const months = runPlan(parsePlan(withAid())).cashflow.months;
    const jan = months.find((m) => m.month === "2027-01")!;
    expect(jan.items).toContainEqual({ category: "student-aid", amount: 200_000 });
    expect(jan.items).toContainEqual({ category: "student-loan", amount: 300_000 });
    const feb = months.find((m) => m.month === "2027-02")!;
    expect(feb.items.some((i) => i.category === "student-loan")).toBe(false);
  });

  it("still counts an older plan's studentAid as a grant", () => {
    const base = basePlan();
    const input = {
      ...base,
      terms: base.terms.map((t) => (t.kind === "study" ? { ...t, studentAid: 100_000 } : t)),
    };
    expect(studentDebt(parsePlan(input)).grants).toBe(200_000);
  });
});
