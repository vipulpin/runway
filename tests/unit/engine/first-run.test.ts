import { describe, expect, it } from "vitest";
import { accuracyCards } from "@/engine/accuracy";
import {
  estimateHourlyPay,
  estimateRent,
  estimateTuitionPerTerm,
  type TuitionRow,
  type WageRow,
} from "@/engine/estimates";
import { DEFAULT_MONTHLY_LIVING, planFromFirstRun } from "@/engine/first-run";
import { runPlan } from "@/engine/plan";
import { parsePlan } from "@/engine/schema";
import { SequenceError, termsFromPattern } from "@/engine/sequence";

const tuition: TuitionRow[] = [
  {
    province: "ON",
    fieldOfStudy: "Engineering",
    academicYear: "2026/2027",
    annualCents: 1_356_000,
  },
  {
    province: "ON",
    fieldOfStudy: "Total, field of study",
    academicYear: "2026/2027",
    annualCents: 900_001,
  },
  {
    province: "CA",
    fieldOfStudy: "Engineering",
    academicYear: "2026/2027",
    annualCents: 1_000_000,
  },
];

const wage = (roleCategory: string, province: string, low: number, median: number): WageRow => ({
  roleCategory,
  noc: "x",
  nocTitle: "x",
  province,
  lowCents: low,
  medianCents: median,
  highCents: median * 2,
  referencePeriod: "2024-2025",
});
const wages = [
  wage("software", "ON", 3_000, 5_000),
  wage("software", "ON", 3_101, 5_200),
  wage("software", "CA", 2_800, 4_800),
  wage("finance", "CA", 2_500, 4_000),
];

describe("termsFromPattern", () => {
  it("lays terms back to back and joins neighbouring work terms", () => {
    expect(termsFromPattern("2027-01", ["study", "work", "work", "study"])).toEqual([
      { kind: "study", startMonth: "2027-01", lengthMonths: 4 },
      { kind: "work", startMonth: "2027-05", lengthMonths: 8 },
      { kind: "study", startMonth: "2028-01", lengthMonths: 4 },
    ]);
  });
  it("keeps neighbouring study terms separate (each has its own tuition)", () => {
    expect(termsFromPattern("2026-09", ["study", "study"]).map((t) => t.startMonth)).toEqual([
      "2026-09",
      "2027-01",
    ]);
  });
  it("supports other term lengths", () => {
    expect(termsFromPattern("2027-01", ["work"], 6)[0]!.lengthMonths).toBe(6);
  });
  it("rejects an empty pattern or a silly length", () => {
    expect(() => termsFromPattern("2027-01", [])).toThrow(SequenceError);
    expect(() => termsFromPattern("2027-01", ["study"], 0)).toThrow(SequenceError);
  });
});

describe("estimates", () => {
  it("halves annual tuition for one term and names the source", () => {
    expect(estimateTuitionPerTerm(tuition, "ON", "Engineering")).toEqual({
      amount: 678_000,
      source: "Statistics Canada average tuition, ON, Engineering, 2026/2027, ÷ 2 terms",
    });
  });
  it("falls back to all programs, then Canada", () => {
    expect(estimateTuitionPerTerm(tuition, "ON", "Law")!.amount).toBe(450_001); // rounds half up
    expect(estimateTuitionPerTerm(tuition, "BC", "Engineering")!.source).toMatch(/Canada/);
    expect(estimateTuitionPerTerm([], "BC", "Engineering")).toBeNull();
  });
  it("averages a role category's occupations in the province", () => {
    expect(estimateHourlyPay(wages, "software", "ON")).toEqual({
      amount: 3_051, // (3,000 + 3,101) / 2 = 3,050.5 → 3,051
      source: "Job Bank low wage, ON, 2024-2025",
    });
    expect(estimateHourlyPay(wages, "software", "ON", "median")!.amount).toBe(5_100);
  });
  it("falls back to the national wage, or nothing", () => {
    expect(estimateHourlyPay(wages, "finance", "BC")!.source).toBe(
      "Job Bank low wage, Canada, 2024-2025",
    );
    expect(estimateHourlyPay(wages, "nursing", "BC")).toBeNull();
  });
  it("finds a city's average room rent", () => {
    const rent = [
      {
        city: "Toronto",
        province: "ON",
        unitType: "Room",
        quarter: "2026-07",
        monthlyCents: 85_000,
      },
    ];
    expect(estimateRent(rent, "Toronto")!.amount).toBe(85_000);
    expect(estimateRent(rent, "Toronto", "Apartment - 1 bedroom")).toBeNull();
  });
});

const answers = {
  province: "ON" as const,
  fieldOfStudy: "Engineering",
  roleCategory: "software",
  city: "Toronto",
  startMonth: "2026-09",
  pattern: ["study", "study", "work", "study", "work", "work", "study"] as const,
  monthlyRent: 85_000,
  startingBalance: 500_000,
};

describe("planFromFirstRun", () => {
  const plan = parsePlan(planFromFirstRun(answers, { tuition, wages }));

  it("builds a valid plan with labelled estimates", () => {
    expect(plan.terms.map((t) => `${t.kind}:${t.startMonth}:${t.lengthMonths}`)).toEqual([
      "study:2026-09:4",
      "study:2027-01:4",
      "work:2027-05:4",
      "study:2027-09:4",
      "work:2028-01:8",
      "study:2028-09:4",
    ]);
    const study = plan.terms[0]!;
    const work = plan.terms[2]!;
    expect(study.kind === "study" && [study.tuition, study.tuitionSource]).toEqual([
      678_000,
      "statcan",
    ]);
    expect(work.kind === "work" && [work.pay.amount, work.pay.source]).toEqual([3_051, "jobbank"]);
    expect(plan.defaults.monthlyLiving).toBe(DEFAULT_MONTHLY_LIVING);
    expect(plan.homeProvince).toBe("ON");
  });

  it("runs through the whole engine", () => {
    const result = runPlan(plan);
    expect(result.tax.supported).toBe(true);
    expect(result.facts.startMonth).toBe("2026-09");
  });

  it("still works with no reference data (zero tuition, fallback pay)", () => {
    const bare = parsePlan(planFromFirstRun(answers, { tuition: [], wages: [] }));
    const work = bare.terms.find((t) => t.kind === "work")!;
    expect(work.kind === "work" && work.pay.amount).toBe(2_000);
  });
});

describe("accuracyCards", () => {
  it("ranks estimates by how much they could move the lowest balance", () => {
    const plan = parsePlan(planFromFirstRun(answers, { tuition, wages }));
    const cards = accuracyCards(plan);
    expect(cards).toHaveLength(3);
    expect(cards.map((c) => c.impact)).toEqual(
      [...cards.map((c) => c.impact)].sort((a, b) => b - a),
    );
    expect(cards.every((c) => c.impact > 0)).toBe(true);
    expect(cards[0]!.title).toMatch(/^Add your real (pay|tuition) for (Fall|Winter|Summer) \d{4}$/);
  });

  it("has nothing to suggest once every number is real", () => {
    const plan = parsePlan({
      ...planFromFirstRun(answers, { tuition, wages }),
      terms: [
        {
          kind: "study",
          id: "s",
          startMonth: "2027-01",
          lengthMonths: 4,
          tuition: 500_000,
          monthlyRent: 85_000,
        },
        {
          kind: "work",
          id: "w",
          startMonth: "2027-05",
          lengthMonths: 4,
          province: "ON",
          city: "Ottawa",
          pay: { amount: 2_500, source: "offer" },
          monthlyRent: 85_000,
        },
      ],
    });
    expect(accuracyCards(plan)).toEqual([]);
  });
});
