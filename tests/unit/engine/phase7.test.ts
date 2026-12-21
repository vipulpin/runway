import { describe, expect, it } from "vitest";
import { compareOffers } from "@/engine/offers";
import { runPlan } from "@/engine/plan";
import { ruleMetaSchema } from "@/engine/rules/meta";
import { FHSA, meta as savingsMeta, savingsYear } from "@/engine/rules/savings";
import { STUDENT_AID } from "@/engine/rules/student-aid";
import { savingsSplit } from "@/engine/savings";
import { parsePlan, type PlanInput } from "@/engine/schema";
import { studentAidNotices } from "@/engine/student-aid";
import { basePlan } from "./fixtures";

const plan = parsePlan(basePlan());

describe("savings and student-aid rules files", () => {
  it("have valid metadata, and UNVERIFIED ones say what to check", () => {
    expect(ruleMetaSchema.safeParse(savingsMeta).success).toBe(true);
    for (const rule of Object.values(STUDENT_AID)) {
      expect(ruleMetaSchema.safeParse(rule!.meta).success).toBe(true);
    }
  });

  it("use the CRA limits, reusing the latest year after that", () => {
    expect(savingsYear(2026)).toMatchObject({
      tfsaLimit: 700_000,
      rrspLimit: 3_381_000,
      borrowed: false,
    });
    expect(savingsYear(2027)).toMatchObject({
      tfsaLimit: 750_000,
      rrspLimit: 3_539_000,
      borrowed: false,
    });
    expect(savingsYear(2030)).toMatchObject({ year: 2027, borrowed: true });
    expect(savingsYear(2020)).toMatchObject({ year: 2026, borrowed: true });
    expect(FHSA).toEqual({ annual: 800_000, lifetime: 4_000_000, carryForwardMax: 800_000 });
  });
});

describe("compareOffers", () => {
  const offers = [
    { label: "A", pay: { type: "hourly" as const, amount: 2_500, hoursPerWeek: 40 } },
    {
      label: "B",
      pay: { type: "hourly" as const, amount: 3_000, hoursPerWeek: 40 },
      monthlyRent: 160_000,
    },
  ];

  it("offer A with the plan's own pay matches the plan exactly", () => {
    const [a] = compareOffers(plan, "w1", offers);
    expect(a!.endingBalance).toBe(runPlan(plan).facts.endingBalance);
    expect(a!.months).toBe(4);
    expect(a!.takeHome).toBe(a!.gross - a!.deductions);
    expect(a!.termNet).toBe(a!.takeHome - a!.costs);
    expect(a!.costs).toBe(4 * (120_000 + 50_000));
  });

  it("more pay means more gross and tax; more rent means more costs", () => {
    const [a, b] = compareOffers(plan, "Summer 2027", offers);
    expect(b!.gross).toBeGreaterThan(a!.gross);
    expect(b!.deductions).toBeGreaterThan(a!.deductions);
    expect(b!.costs - a!.costs).toBe(4 * 40_000);
    // Ending balance changes by the term difference plus the refund difference.
    expect(b!.endingBalance - a!.endingBalance).toBe(
      b!.termNet - a!.termNet + (b!.refunds - a!.refunds),
    );
  });

  it("handles an 8-month offer, a salary, a bonus and relocation", () => {
    const [r] = compareOffers(plan, "w1", [
      {
        label: "Long",
        pay: { type: "salary", amount: 6_000_000 },
        lengthMonths: 8,
        signingBonus: 100_000,
        relocation: 50_000,
      },
    ]);
    expect(r!.months).toBe(8);
    expect(r!.plan.terms[2]?.startMonth).toBe("2028-01");
    const [plain] = compareOffers(plan, "w1", [
      { label: "Long", pay: { type: "salary", amount: 6_000_000 }, lengthMonths: 8 },
    ]);
    expect(r!.gross - plain!.gross).toBe(150_000);
  });

  it("rejects a study term", () => {
    expect(() => compareOffers(plan, "s1", offers)).toThrow(/work term/);
  });
});

describe("studentAidNotices", () => {
  const withAid = (province?: "ON" | "BC", aid = 300_000): PlanInput => {
    const p = basePlan();
    const s2 = p.terms[2]!;
    if (s2.kind === "study")
      Object.assign(s2, { studentAid: aid, ...(province ? { province } : {}) });
    return p;
  };

  it("no aid, no notice", () => {
    expect(studentAidNotices(plan)).toEqual([]);
  });

  it("Ontario: names OSAP, compares the co-op pay with the per-term amount, and is marked unverified", () => {
    const [n] = studentAidNotices(parsePlan(withAid()));
    expect(n).toMatchObject({
      studyTermLabel: "Fall 2027",
      program: "OSAP",
      threshold: 560_000,
      workTermLabels: ["Summer 2027"],
      unverified: true,
    });
    // $25/h × 40 h × 17 weeks = $17,000.
    expect(n!.coopGross).toBe(1_700_000);
    expect(n!.aboveThreshold).toBe(true);
  });

  it("other provinces get a general notice with no threshold", () => {
    const [n] = studentAidNotices(parsePlan(withAid("BC")));
    expect(n).toMatchObject({
      province: "BC",
      program: undefined,
      threshold: undefined,
      unverified: false,
    });
  });

  it("a study term with no work term before it gets no notice", () => {
    const p = basePlan();
    Object.assign(p.terms[0]!, { studentAid: 200_000 });
    expect(studentAidNotices(parsePlan(p))).toEqual([]);
  });
});

describe("savingsSplit", () => {
  const rich = parsePlan(basePlan({ startingBalance: 2_000_000 }));

  it("never moves more than the lowest later balance, and the steps add up", () => {
    const split = savingsSplit(rich, "w1");
    const rows = runPlan(rich).cashflow.months;
    const lowestLater = Math.min(...rows.filter((r) => r.month >= "2027-08").map((r) => r.balance));
    expect(split.month).toBe("2027-08");
    expect(split.available).toBe(Math.min(split.balance, lowestLater));
    const total = split.steps.reduce((t, s) => t + s.amount, 0);
    expect(total).toBe(split.balance);
    expect(split.steps.map((s) => s.key)).toEqual([
      "next-terms",
      "emergency",
      "tfsa",
      "rrsp",
      "left",
    ]);
  });

  it("fills the emergency fund (3 months of default costs) before the TFSA", () => {
    const split = savingsSplit(rich, "w1");
    const emergency = split.steps.find((s) => s.key === "emergency")!;
    expect(emergency.cap).toBe(3 * (90_000 + 50_000));
    const tfsa = split.steps.find((s) => s.key === "tfsa")!;
    expect(tfsa.cap).toBe(750_000);
    expect(tfsa.assumed).toMatch(/2027's full TFSA room/);
    if (tfsa.amount > 0) expect(emergency.amount).toBe(emergency.cap);
  });

  it("uses the student's own room and FHSA choice", () => {
    const split = savingsSplit(rich, "w1", {
      tfsaRoom: 0,
      fhsa: true,
      rrspRoom: 100_000,
      emergencySaved: 420_000,
    });
    expect(split.steps.find((s) => s.key === "emergency")!.amount).toBe(0);
    expect(split.steps.find((s) => s.key === "tfsa")).toMatchObject({ amount: 0 });
    expect(split.steps.map((s) => s.key)).toContain("fhsa");
    expect(split.steps.find((s) => s.key === "rrsp")!.assumed).toBeUndefined();
  });

  it("when the plan goes below $0 later, nothing is available to move", () => {
    const poor = parsePlan(basePlan({ startingBalance: -500_000 }));
    const split = savingsSplit(poor, "w1");
    expect(split.available).toBe(0);
    expect(split.shortfallLater).toBe(true);
    expect(split.steps.filter((s) => s.key !== "next-terms").every((s) => s.amount === 0)).toBe(
      true,
    );
  });
});
