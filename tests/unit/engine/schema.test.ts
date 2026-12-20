import { describe, expect, it } from "vitest";
import { parsePlan, PlanError } from "@/engine/schema";
import { basePlan } from "./fixtures";

describe("parsePlan", () => {
  it("accepts a valid plan and fills in defaults", () => {
    const plan = parsePlan(basePlan());
    expect(plan.refundMonth).toBe(5); // May of the following year (docs/09 #7)
    expect(plan.oneTimeItems).toEqual([]);
    const work = plan.terms[1];
    expect(work?.kind).toBe("work");
    if (work?.kind !== "work") return;
    expect(work.pay.frequency).toBe("biweekly");
    expect(work.vacationPayIncluded).toBe(true);
    expect(work.status).toBe("searching");
    expect(work.signingBonus).toBe(0);
  });

  it("rejects overlapping terms", () => {
    const input = basePlan();
    input.terms[1] = { ...input.terms[1]!, startMonth: "2027-04" } as (typeof input.terms)[number];
    expect(() => parsePlan(input)).toThrow(/can't overlap/);
  });

  it("allows a gap between terms", () => {
    const input = basePlan();
    input.terms[2] = { ...input.terms[2]!, startMonth: "2028-01" } as (typeof input.terms)[number];
    expect(() => parsePlan(input)).not.toThrow();
  });

  it("rejects duplicate term ids", () => {
    const input = basePlan();
    input.terms[2] = { ...input.terms[2]!, id: "s1" } as (typeof input.terms)[number];
    expect(() => parsePlan(input)).toThrow(/Duplicate term id/);
  });

  it.each([
    ["fractional cents", { startingBalance: 10.5 }],
    ["an absurd amount", { startingBalance: 10 ** 12 }],
    ["no terms", { terms: [] }],
    ["a bad refund month", { refundMonth: 13 }],
    ["an unknown province", { homeProvince: "XX" }],
  ])("rejects %s with a readable PlanError", (_label, patch) => {
    expect(() => parsePlan({ ...basePlan(), ...patch })).toThrow(PlanError);
  });

  it("rejects a malformed month and says which field", () => {
    const input = basePlan();
    input.terms[0] = { ...input.terms[0]!, startMonth: "Jan 2027" } as (typeof input.terms)[number];
    expect(() => parsePlan(input)).toThrow(/terms\.0\.startMonth/);
  });

  it("supports 8-, 12- and 16-month terms", () => {
    for (const lengthMonths of [8, 12, 16]) {
      const input = basePlan();
      input.terms = [input.terms[1]!].map((t) => ({ ...t, lengthMonths }));
      expect(parsePlan(input).terms[0]?.lengthMonths).toBe(lengthMonths);
    }
  });
});
