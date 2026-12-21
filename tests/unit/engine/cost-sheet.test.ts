import { describe, expect, it } from "vitest";
import {
  estimateFeesPerTerm,
  type FeeRow,
  type TuitionRow,
  type WageRow,
} from "@/engine/estimates";
import {
  estimateStudyCosts,
  planFromFirstRun,
  rebuildPlan,
  schoolYearIndex,
  studyTermCost,
  type FirstRunAnswers,
} from "@/engine/first-run";
import { runPlan } from "@/engine/plan";
import {
  BOOKS_PER_TERM,
  EVERYDAY_MONTHLY,
  GROCERIES_MONTHLY,
  RESIDENCE_WITH_MEAL_PLAN_PER_TERM,
} from "@/engine/rules/living-costs";
import { parsePlan, type StudyTerm } from "@/engine/schema";

const tuition: TuitionRow[] = [
  {
    province: "ON",
    fieldOfStudy: "Engineering",
    academicYear: "2026/2027",
    annualCents: 1_356_000,
  },
];
const fees: FeeRow[] = [
  { province: "ON", academicYear: "2026/2027", annualCents: 134_900 },
  { province: "CA", academicYear: "2026/2027", annualCents: 127_101 },
];
const wages: WageRow[] = [
  {
    roleCategory: "software",
    noc: "x",
    nocTitle: "x",
    province: "ON",
    lowCents: 3_000,
    medianCents: 5_000,
    highCents: 9_000,
    referencePeriod: "2024-2025",
  },
];
const data = { tuition, wages, fees };

const base: FirstRunAnswers = {
  province: "ON",
  fieldOfStudy: "Engineering",
  roleCategory: "software",
  startMonth: "2026-09",
  // Fall 26 S, Winter 27 S, Summer 27 W, Fall 27 S, Winter 28 W, Summer 28 S
  pattern: ["study", "study", "work", "study", "work", "study"],
  monthlyRent: 80_000,
  startingBalance: 500_000,
};

const studyTerms = (answers: FirstRunAnswers) =>
  parsePlan(planFromFirstRun(answers, data)).terms.filter(
    (t): t is StudyTerm => t.kind === "study",
  );

describe("estimateFeesPerTerm", () => {
  it("halves the province's yearly fees", () => {
    expect(estimateFeesPerTerm(fees, "ON")?.amount).toBe(67_450);
  });
  it("falls back to Canada, rounding half away from zero", () => {
    const fee = estimateFeesPerTerm(fees, "BC");
    expect(fee?.amount).toBe(63_551);
    expect(fee?.source).toContain("Canada");
  });
  it("returns null with no rows", () => {
    expect(estimateFeesPerTerm([], "ON")).toBeNull();
  });
});

describe("estimateStudyCosts", () => {
  it("prefills every line and says where each came from", () => {
    const { costs, sources } = estimateStudyCosts(data, "ON", "Engineering", null);
    expect(costs).toEqual({
      tuitionPerTerm: 678_000,
      feesPerTerm: 67_450,
      booksPerTerm: BOOKS_PER_TERM,
      residencePerTerm: RESIDENCE_WITH_MEAL_PLAN_PER_TERM,
      rentMonthly: 0,
      groceriesMonthly: GROCERIES_MONTHLY,
      everydayMonthly: EVERYDAY_MONTHLY,
    });
    expect(sources.tuitionPerTerm).toContain("Statistics Canada");
    expect(sources.rentMonthly).toBe("Type your rent");
  });
});

describe("schoolYearIndex", () => {
  it("counts whole years from the first study term", () => {
    expect(schoolYearIndex("2026-09", "2026-09")).toBe(0);
    expect(schoolYearIndex("2026-09", "2027-01")).toBe(0);
    expect(schoolYearIndex("2026-09", "2027-09")).toBe(1);
    expect(schoolYearIndex("2026-09", "2028-05")).toBe(1);
    expect(schoolYearIndex("2026-09", "2026-01")).toBe(0);
  });
});

describe("planFromFirstRun with a cost sheet", () => {
  it("first year in residence, then off campus", () => {
    const terms = studyTerms({ ...base, housingByYear: ["residence", "off-campus"] });
    const [fall, winter, fall2] = terms;
    expect(fall?.housing).toBe("residence");
    expect(winter?.housing).toBe("residence");
    expect(fall?.residenceFee).toBe(RESIDENCE_WITH_MEAL_PLAN_PER_TERM);
    expect(fall?.monthlyRent).toBe(0);
    // The meal plan covers food: only everyday spending is left.
    expect(fall?.monthlyLiving).toBe(EVERYDAY_MONTHLY);
    expect(fall2?.housing).toBe("off-campus");
    expect(fall2?.residenceFee).toBe(0);
    expect(fall2?.monthlyRent).toBe(80_000);
    expect(fall2?.monthlyLiving).toBe(GROCERIES_MONTHLY + EVERYDAY_MONTHLY);
    // Later years repeat the last choice.
    expect(terms.at(-1)?.housing).toBe("off-campus");
  });

  it("living at home: no rent, no residence, no groceries", () => {
    const [term] = studyTerms({ ...base, housingByYear: ["home"] });
    expect(term).toMatchObject({ housing: "home", monthlyRent: 0, residenceFee: 0 });
    expect(term?.monthlyLiving).toBe(EVERYDAY_MONTHLY);
  });

  it("uses the student's edited costs over the estimates", () => {
    const [term] = studyTerms({
      ...base,
      housingByYear: ["residence"],
      costs: { tuitionPerTerm: 700_000, residencePerTerm: 820_000, booksPerTerm: 0 },
    });
    expect(term).toMatchObject({ tuition: 700_000, residenceFee: 820_000, books: 0, fees: 67_450 });
  });

  it("uses a typed co-op wage, labelled as the student's own", () => {
    const plan = parsePlan(planFromFirstRun({ ...base, hourlyPay: 2_400 }, data));
    const work = plan.terms.find((t) => t.kind === "work");
    expect(work?.kind === "work" && work.pay).toMatchObject({ amount: 2_400, source: "offer" });
  });

  it("charges tuition, fees, residence and books in the first month of the term", () => {
    const plan = parsePlan(planFromFirstRun({ ...base, housingByYear: ["residence"] }, data));
    const sept = runPlan(plan).cashflow.months.find((m) => m.month === "2026-09");
    const by = (c: string) => sept?.items.find((i) => i.category === c)?.amount;
    expect(by("tuition")).toBe(-678_000);
    expect(by("fees")).toBe(-67_450);
    expect(by("residence")).toBe(-RESIDENCE_WITH_MEAL_PLAN_PER_TERM);
    expect(by("books")).toBe(-BOOKS_PER_TERM);
    const oct = runPlan(plan).cashflow.months.find((m) => m.month === "2026-10");
    expect(oct?.items.some((i) => i.category === "residence" || i.category === "fees")).toBe(false);
  });

  it("spreads fees with tuition when tuition is spread", () => {
    const plan = parsePlan(planFromFirstRun({ ...base, housingByYear: ["off-campus"] }, data));
    const term = plan.terms[0] as StudyTerm;
    term.tuitionTiming = "spread";
    const fees4 = runPlan(plan)
      .cashflow.months.slice(0, 4)
      .map((m) => m.items.find((i) => i.category === "fees")?.amount ?? 0);
    expect(fees4.reduce((a, b) => a + b, 0)).toBe(-67_450);
    expect(fees4.every((f) => f < 0)).toBe(true);
  });

  it("without a cost sheet keeps the old plan exactly (rent everywhere, $800 living)", () => {
    const terms = studyTerms(base);
    expect(terms[0]).toMatchObject({ monthlyRent: 80_000, fees: 0, residenceFee: 0, books: 0 });
    expect(terms[0]?.housing).toBeUndefined();
    expect(terms[0]?.monthlyLiving).toBeUndefined();
  });

  it("tax uses tuition only, not fees or residence", () => {
    const withSheet = runPlan(
      parsePlan(planFromFirstRun({ ...base, housingByYear: ["residence"] }, data)),
    );
    const without = runPlan(parsePlan(planFromFirstRun(base, data)));
    expect(withSheet.tax.years.map((y) => y.tuition.paid)).toEqual(
      without.tax.years.map((y) => y.tuition.paid),
    );
  });
});

describe("studyTermCost", () => {
  const costs = estimateStudyCosts(data, "ON", "Engineering", {
    amount: 80_000,
    source: "x",
  }).costs;
  it("residence: tuition, fees, books, residence and everyday spending", () => {
    expect(studyTermCost(costs, "residence")).toBe(
      678_000 + 67_450 + BOOKS_PER_TERM + RESIDENCE_WITH_MEAL_PLAN_PER_TERM + 4 * EVERYDAY_MONTHLY,
    );
  });
  it("off campus: rent and groceries instead of residence", () => {
    expect(studyTermCost(costs, "off-campus")).toBe(
      678_000 + 67_450 + BOOKS_PER_TERM + 4 * (80_000 + GROCERIES_MONTHLY + EVERYDAY_MONTHLY),
    );
  });
  it("at home: no housing or food", () => {
    expect(studyTermCost(costs, "home", 8)).toBe(
      678_000 + 67_450 + BOOKS_PER_TERM + 8 * EVERYDAY_MONTHLY,
    );
  });
  it("matches the cashflow's spending for a residence term", () => {
    const plan = parsePlan(planFromFirstRun({ ...base, housingByYear: ["residence"] }, data));
    const spent = runPlan(plan)
      .cashflow.months.slice(0, 4)
      .flatMap((m) => m.items)
      .filter((i) => i.amount < 0)
      .reduce((s, i) => s - i.amount, 0);
    expect(spent).toBe(studyTermCost({ ...costs, rentMonthly: 80_000 }, "residence"));
  });
});

describe("rebuildPlan", () => {
  const before = parsePlan(planFromFirstRun({ ...base, housingByYear: ["residence"] }, data));
  const work = before.terms.find((t) => t.kind === "work")!;
  const study = before.terms[0] as StudyTerm;
  const edited = {
    ...before,
    oneTimeItems: [{ id: "laptop", month: "2026-10", amount: -150_000, label: "Laptop" }],
    refundMonth: 4,
    terms: before.terms.map((t) =>
      t.id === work.id && t.kind === "work"
        ? { ...t, company: "Acme", signingBonus: 200_000, city: "Toronto", province: "ON" as const }
        : t.id === study.id && t.kind === "study"
          ? { ...t, scholarships: 100_000 }
          : t,
    ),
  };

  it("keeps term details and one-time items, takes costs and pay from the new setup", () => {
    const next = planFromFirstRun(
      { ...base, housingByYear: ["off-campus"], hourlyPay: 2_500 },
      data,
    );
    const rebuilt = parsePlan(rebuildPlan(next, edited));
    const w = rebuilt.terms.find((t) => t.id === work.id);
    expect(w?.kind === "work" && w).toMatchObject({
      company: "Acme",
      signingBonus: 200_000,
      city: "Toronto",
      pay: { amount: 2_500 },
    });
    const s = rebuilt.terms[0] as StudyTerm;
    expect(s).toMatchObject({ scholarships: 100_000, housing: "off-campus", residenceFee: 0 });
    expect(rebuilt.oneTimeItems).toHaveLength(1);
    expect(rebuilt.refundMonth).toBe(4);
  });

  it("drops details of a term that became a different kind", () => {
    const flipped = planFromFirstRun(
      { ...base, pattern: ["study", "study", "study", "study", "work", "study"] },
      data,
    );
    const rebuilt = parsePlan(rebuildPlan(flipped, edited));
    expect(rebuilt.terms.some((t) => t.kind === "work" && t.company === "Acme")).toBe(false);
  });

  it("with no previous plan returns the new one unchanged", () => {
    const next = planFromFirstRun(base, data);
    expect(rebuildPlan(next, null)).toBe(next);
  });
});

describe("student aid from setup", () => {
  it("puts the same grant and loan on every study term", () => {
    const plan = parsePlan(
      planFromFirstRun({ ...base, aidPerTerm: { grant: 150_000, loan: 250_000 } }, data),
    );
    const studies = plan.terms.filter((t): t is StudyTerm => t.kind === "study");
    expect(studies.length).toBeGreaterThan(1);
    for (const t of studies) expect([t.aidGrant, t.aidLoan]).toEqual([150_000, 250_000]);
    expect(plan.terms.some((t) => t.kind === "work" && "aidLoan" in t)).toBe(false);
  });

  it("leaves aid at zero when the student isn't getting any", () => {
    const plan = parsePlan(planFromFirstRun(base, data));
    for (const t of plan.terms) if (t.kind === "study") expect(t.aidGrant + t.aidLoan).toBe(0);
  });
});
