import { describe, expect, it } from "vitest";
import { annualTax, type AnnualInput } from "@/engine/tax/annual";

function input(overrides: Partial<AnnualInput> = {}): AnnualInput {
  return {
    year: 2027,
    province: "ON",
    employmentIncome: 0,
    withheld: { incomeTax: 0, cpp: 0, ei: 0 },
    tuitionPaid: 0,
    carryForward: { federal: 0, provincial: 0 },
    ...overrides,
  };
}

// Hand-worked in docs/tax-test-cases.md. Amounts are cents.
describe("annualTax", () => {
  it("no income, tuition only: nothing owed, all tuition carried forward (Ontario)", () => {
    const r = annualTax(input({ tuitionPaid: 650_000 }));
    expect(r.owed).toEqual({ federal: 0, provincial: 0, cpp: 0, ei: 0 });
    expect(r.refund).toBe(0);
    // Ontario has no current-year tuition credit, so only the federal amount carries forward.
    expect(r.carryForward).toEqual({ federal: 650_000, provincial: 0 });
  });

  it("no income, tuition only: BC carries the provincial amount forward too", () => {
    const r = annualTax(input({ province: "BC", tuitionPaid: 650_000 }));
    expect(r.carryForward).toEqual({ federal: 650_000, provincial: 650_000 });
  });

  it("case A: Ontario, $18,000 from one work term, $6,500 tuition", () => {
    const r = annualTax(
      input({
        employmentIncome: 1_800_000,
        withheld: { incomeTax: 150_000, cpp: 83_375, ei: 29_520 },
        tuitionPaid: 650_000,
      }),
    );
    expect(r.owed).toEqual({ federal: 0, provincial: 0, cpp: 83_375, ei: 29_520 });
    expect(r.taxableIncome).toBe(1_785_500);
    expect(r.tuition.usedFederal).toBe(0);
    expect(r.carryForward.federal).toBe(650_000);
    expect(r.refund).toBe(150_000); // every dollar of income tax withheld comes back
  });

  it("case B: Ontario, $40,000, $6,500 carried forward, all used", () => {
    const r = annualTax(
      input({
        employmentIncome: 4_000_000,
        withheld: { incomeTax: 400_000, cpp: 209_875, ei: 65_600 },
        carryForward: { federal: 650_000, provincial: 0 },
      }),
    );
    expect(r.owed).toEqual({ federal: 172_567, provincial: 166_121, cpp: 209_875, ei: 65_600 });
    expect(r.provincialDetail.healthPremium).toBe(45_000);
    expect(r.tuition.usedFederal).toBe(650_000);
    expect(r.carryForward.federal).toBe(0);
    expect(r.refund).toBe(400_000 - 172_567 - 166_121);
  });

  it("case C: BC, $40,000, $6,500 current-year tuition, with the BC tax reduction", () => {
    const r = annualTax(
      input({ province: "BC", employmentIncome: 4_000_000, tuitionPaid: 650_000 }),
    );
    expect(r.owed.federal).toBe(172_567);
    expect(r.tuition.usedProvincial).toBe(650_000);
    expect(r.provincialDetail.reduction).toBe(18_929);
    expect(r.owed.provincial).toBe(79_234);
  });

  it("claims only the tuition needed to bring tax to zero, and carries the rest", () => {
    const r = annualTax(input({ employmentIncome: 2_500_000, tuitionPaid: 2_000_000 }));
    expect(r.owed.federal).toBe(0);
    expect(r.tuition.usedFederal).toBeGreaterThan(0);
    expect(r.tuition.usedFederal).toBeLessThan(2_000_000);
    expect(r.carryForward.federal).toBe(2_000_000 - r.tuition.usedFederal);
  });

  it("refunds extra CPP and EI from two employers in one year", () => {
    const r = annualTax(
      input({
        employmentIncome: 4_000_000,
        // Two employers each took off CPP with their own basic exemption, so too much in total.
        withheld: { incomeTax: 338_688, cpp: 229_998, ei: 65_600 },
        carryForward: { federal: 650_000, provincial: 0 },
      }),
    );
    expect(r.refund).toBe(229_998 - 209_875);
  });

  it("shows a balance owing as a negative refund when too little was withheld", () => {
    const r = annualTax(input({ employmentIncome: 4_000_000 }));
    expect(r.refund).toBeLessThan(0);
  });

  it("borrows the nearest rules for years that aren't published yet", () => {
    const r = annualTax(input({ year: 2029, employmentIncome: 1_000_000 }));
    expect(r.rulesYear).toBe(2027);
    expect(r.borrowedRules).toBe(true);
  });
});
