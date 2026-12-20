import { describe, expect, it } from "vitest";
import { rules as ab } from "@/engine/rules/2027/ab";
import { rules as bc } from "@/engine/rules/2027/bc";
import { rules as federal } from "@/engine/rules/2027/federal";
import { rules as on } from "@/engine/rules/2027/on";
import {
  bracketTax,
  federalBasicTax,
  phasedAmount,
  provincialBasicTax,
  provincialTax,
} from "@/engine/tax/calc";

// Every expected value here was worked out by hand from the 2027 T4127 tables (see
// docs/tax-test-cases.md). Amounts are cents.
const noCredits = { cppBase: 0, ei: 0, employmentIncome: 0 };

describe("bracketTax", () => {
  it("uses the lowest bracket for small incomes", () => {
    expect(bracketTax(federal.brackets, 3_000_000)).toBe(420_000); // 14% of $30,000
  });

  it("uses rate × A − constant in higher brackets", () => {
    // 20.5% × $100,000 − $3,903
    expect(bracketTax(federal.brackets, 10_000_000)).toBe(1_659_700);
  });

  it("is zero on zero income", () => {
    expect(bracketTax(federal.brackets, 0)).toBe(0);
  });

  it("is continuous at a bracket threshold", () => {
    const t = federal.brackets[1]!.threshold;
    expect(
      Math.abs(bracketTax(federal.brackets, t) - bracketTax(federal.brackets, t - 1)),
    ).toBeLessThan(100);
  });
});

describe("phasedAmount (federal basic personal amount)", () => {
  const bpa = federal.basicPersonalAmount;
  it("is the full amount up to the phase-out start", () => {
    expect(phasedAmount(bpa, 0)).toBe(1_687_900);
    expect(phasedAmount(bpa, bpa.phaseOutStart)).toBe(1_687_900);
  });
  it("is halfway down at the midpoint", () => {
    expect(phasedAmount(bpa, (bpa.phaseOutStart + bpa.phaseOutEnd) / 2)).toBe(1_604_650);
  });
  it("is the minimum past the end", () => {
    expect(phasedAmount(bpa, 50_000_000)).toBe(1_521_400);
  });
});

describe("federalBasicTax", () => {
  it("subtracts the basic personal amount credit", () => {
    // $4,200 − 14% × $16,879
    expect(federalBasicTax(federal, 3_000_000, noCredits)).toBe(183_694);
  });
  it("never goes below zero", () => {
    expect(federalBasicTax(federal, 1_000_000, noCredits)).toBe(0);
  });
  it("caps the CPP/EI credit at the year's maximums", () => {
    const huge = { cppBase: 10_000_000, ei: 10_000_000, employmentIncome: 0 };
    const capped = {
      cppBase: federal.cpp.maxBaseContribution,
      ei: federal.ei.maxPremium,
      employmentIncome: 0,
    };
    expect(federalBasicTax(federal, 8_000_000, huge)).toBe(
      federalBasicTax(federal, 8_000_000, capped),
    );
  });
});

describe("provincialTax: Ontario", () => {
  it("adds the 20% surtax above the first threshold", () => {
    expect(provincialTax(on, 700_000, 10_000_000).surtax).toBe(21_200);
  });
  it("adds both surtax tiers above the second threshold", () => {
    // 20% × $2,060 + 36% × $397
    expect(provincialTax(on, 800_000, 10_000_000).surtax).toBe(55_492);
  });
  it.each([
    [1_900_000, 0],
    [2_100_000, 6_000],
    [3_000_000, 30_000],
    [3_700_000, 36_000],
    [4_000_000, 45_000],
    [5_000_000, 60_000],
    [25_000_000, 90_000],
  ])("Ontario Health Premium at taxable income %i is %i", (A, premium) => {
    expect(provincialTax(on, 0, A).healthPremium).toBe(premium);
  });
  it("applies the Ontario tax reduction to small basic tax", () => {
    // min($400, 2 × $306 − $400) = $212 off
    const r = provincialTax(on, 40_000, 1_500_000);
    expect(r.reduction).toBe(21_200);
    expect(r.total).toBe(18_800);
  });
  it("wipes out very small tax entirely", () => {
    expect(provincialTax(on, 10_000, 1_500_000).total).toBe(0);
  });
});

describe("provincialTax: British Columbia", () => {
  it("gives the full reduction (up to tax) at low income", () => {
    expect(provincialTax(bc, 50_000, 2_000_000).total).toBe(0);
  });
  it("phases the reduction down between the thresholds", () => {
    // $690 − 3.56% × ($35,000 − $25,570) = $354.29
    const r = provincialTax(bc, 100_000, 3_500_000);
    expect(r.reduction).toBe(35_429);
    expect(r.total).toBe(64_571);
  });
  it("gives no reduction past the upper threshold", () => {
    expect(provincialTax(bc, 100_000, 5_000_000).reduction).toBe(0);
  });
});

describe("provincialBasicTax", () => {
  const credits = { cppBase: 173_375, ei: 65_600, employmentIncome: 4_000_000 };
  it("Alberta at $39,635 taxable", () => {
    // 8% × 39,635 − 8% × 23,225 − 8% × (1,733.75 + 656)
    expect(provincialBasicTax(ab, federal, 3_963_500, credits)).toBe(112_162);
  });
  it("Alberta supplemental credit (K5P) applies 25% of credits above the threshold", () => {
    const tweaked = { ...ab, albertaSupplementalCredit: { threshold: 100_000, rate: 0.25 } };
    // (185,800 + 19,118 − 100,000) × 25% = 26,229.5 → 26,230
    expect(provincialBasicTax(tweaked, federal, 3_963_500, credits)).toBe(112_162 - 26_230);
  });
  it("Ontario uses its own basic personal amount", () => {
    expect(provincialBasicTax(on, federal, 3_963_500, credits)).toBe(121_121);
  });
});
