import { describe, expect, it } from "vitest";
import { sum } from "@/engine/money";
import { workTermPay } from "@/engine/pay";
import { rules as federal2027 } from "@/engine/rules/2027/federal";
import { type WorkTerm, workTermSchema } from "@/engine/schema";
import { annualTax } from "@/engine/tax/annual";
import { termWithholding } from "@/engine/tax/payroll";

type TermInput = Omit<Partial<WorkTerm>, "pay"> & { pay?: Partial<WorkTerm["pay"]> };

function term(input: TermInput = {}): WorkTerm {
  return workTermSchema.parse({
    kind: "work",
    id: "w",
    startMonth: "2027-05",
    lengthMonths: 4,
    province: "ON",
    monthlyRent: 100_000,
    ...input,
    pay: { type: "hourly", amount: 2_500, hoursPerWeek: 40, frequency: "biweekly", ...input.pay },
  });
}

describe("termWithholding", () => {
  it("matches a hand-worked Ontario biweekly period of $2,000 (2027)", () => {
    const t = term({ weeksWorked: 16 }); // 16 weeks × 40 h × $25 = $16,000 in 8 periods of $2,000
    const pay = workTermPay(t, 0);
    expect(pay.periodGross).toEqual(Array(8).fill(200_000));
    const [may] = termWithholding(t, pay);
    // Per period: CPP $107.26, EI $32.80, income tax $252.46 (docs/tax-test-cases.md, case P1).
    expect(may).toEqual({
      month: "2027-05",
      incomeTax: 2 * 25_246,
      cpp: 2 * 10_726,
      ei: 2 * 3_280,
      taxablePay: 400_000,
    });
  });

  it("over-withholds on a 4-month term, so the return gives money back", () => {
    const t = term();
    const deductions = termWithholding(t, workTermPay(t, 0.04));
    const withheld = {
      incomeTax: sum(deductions.map((d) => d.incomeTax)),
      cpp: sum(deductions.map((d) => d.cpp)),
      ei: sum(deductions.map((d) => d.ei)),
    };
    const result = annualTax({
      year: 2027,
      province: "ON",
      employmentIncome: sum(deductions.map((d) => d.taxablePay)),
      withheld,
      tuitionPaid: 0,
      carryForward: { federal: 0, provincial: 0 },
    });
    expect(withheld.incomeTax).toBeGreaterThan(0);
    expect(result.refund).toBeGreaterThan(0);
  });

  it("stops CPP and EI at the year's maximum", () => {
    const t = term({
      startMonth: "2027-01",
      lengthMonths: 12,
      pay: { type: "salary", amount: 15_000_000 },
    });
    const d = termWithholding(t, workTermPay(t, 0));
    expect(sum(d.map((m) => m.cpp))).toBe(federal2027.cpp.maxContribution);
    expect(sum(d.map((m) => m.ei))).toBe(federal2027.ei.maxPremium);
    expect(d.at(-1)!.cpp).toBe(0);
  });

  it("starts CPP and EI again on January 1", () => {
    const t = term({
      startMonth: "2026-05",
      lengthMonths: 12,
      pay: { type: "salary", amount: 20_000_000 },
    });
    const d = termWithholding(t, workTermPay(t, 0));
    const dec = d.find((m) => m.month === "2026-12")!;
    const jan = d.find((m) => m.month === "2027-01")!;
    expect(dec.cpp).toBe(0); // 2026 maximum already reached
    expect(jan.cpp).toBeGreaterThan(0);
    expect(jan.ei).toBeGreaterThan(0);
  });

  it("taxes a signing bonus in the first month and counts it as income", () => {
    const plain = term();
    const withBonus = term({ signingBonus: 500_000 });
    const a = termWithholding(plain, workTermPay(plain, 0));
    const b = termWithholding(withBonus, workTermPay(withBonus, 0));
    expect(b[0]!.taxablePay - a[0]!.taxablePay).toBe(500_000);
    expect(b[0]!.incomeTax).toBeGreaterThan(a[0]!.incomeTax);
    expect(b[1]).toEqual(a[1]);
  });

  it("does not tax relocation (treated as a reimbursement)", () => {
    const plain = term();
    const moved = term({ relocation: 200_000 });
    expect(termWithholding(moved, workTermPay(moved, 0))).toEqual(
      termWithholding(plain, workTermPay(plain, 0)),
    );
  });

  it("counts a housing stipend as taxable pay", () => {
    const t = term({ housingStipendMonthly: 50_000 });
    const plain = term();
    const a = termWithholding(plain, workTermPay(plain, 0));
    const b = termWithholding(t, workTermPay(t, 0));
    expect(b[0]!.taxablePay - a[0]!.taxablePay).toBe(50_000);
    expect(b[0]!.incomeTax).toBeGreaterThan(a[0]!.incomeTax);
  });

  it("withholds nothing on zero pay", () => {
    const t = term({ pay: { amount: 0 } });
    for (const m of termWithholding(t, workTermPay(t, 0))) {
      expect([m.incomeTax, m.cpp, m.ei]).toEqual([0, 0, 0]);
    }
  });

  it("handles an 8-month term across two years with each year's own rules", () => {
    const t = term({ startMonth: "2026-09", lengthMonths: 8, province: "AB" });
    const d = termWithholding(t, workTermPay(t, 0));
    expect(d.map((m) => m.month)).toEqual([
      "2026-09",
      "2026-10",
      "2026-11",
      "2026-12",
      "2027-01",
      "2027-02",
      "2027-03",
      "2027-04",
    ]);
    expect(d.every((m) => m.incomeTax > 0 && m.cpp > 0 && m.ei > 0)).toBe(true);
  });
});
