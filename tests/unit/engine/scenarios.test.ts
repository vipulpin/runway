import { describe, expect, it } from "vitest";
import { NO_WITHHOLDING, runCashflow } from "@/engine/cashflow";
import { computeFacts } from "@/engine/facts";
import { applyChange, compareFacts, findTerm, ScenarioError } from "@/engine/scenarios";
import { parsePlan, type Plan } from "@/engine/schema";
import { basePlan } from "./fixtures";

const plan = () => parsePlan(basePlan());
const facts = (p: Plan) => computeFacts(runCashflow(p, { withholding: NO_WITHHOLDING }));

describe("findTerm", () => {
  it("finds by id or by label, ignoring case", () => {
    expect(findTerm(plan(), "w1").id).toBe("w1");
    expect(findTerm(plan(), "summer 2027").id).toBe("w1");
  });
  it("uses the plan's season names", () => {
    const p = parsePlan(basePlan({ seasonNames: { "1": "Winter", "5": "Spring", "9": "Fall" } }));
    expect(findTerm(p, "Spring 2027").id).toBe("w1");
  });
  it("explains which terms exist when not found", () => {
    expect(() => findTerm(plan(), "Fall 2031")).toThrow(/Winter 2027, Summer 2027, Fall 2027/);
  });
});

describe("applyChange", () => {
  it("never modifies the original plan", () => {
    const base = plan();
    const copy = structuredClone(base);
    applyChange(base, { type: "rent", term: "w1", monthlyRent: 150_000, city: "Toronto" });
    expect(base).toEqual(copy);
  });

  it("rent: changes one term's rent and city", () => {
    const next = applyChange(plan(), {
      type: "rent",
      term: "Summer 2027",
      monthlyRent: 150_000,
      city: "Toronto",
    });
    const w1 = findTerm(next, "w1");
    expect(w1.monthlyRent).toBe(150_000);
    expect(w1.city).toBe("Toronto");
    expect(compareFacts(facts(plan()), facts(next)).endingBalance).toBe(-4 * 30_000);
  });

  it("offer: replaces pay and marks it as a real offer", () => {
    const next = applyChange(plan(), {
      type: "offer",
      term: "w1",
      pay: { amount: 3_000 },
      province: "BC",
      signingBonus: 50_000,
    });
    const w1 = findTerm(next, "w1");
    if (w1.kind !== "work") throw new Error("expected work term");
    expect(w1.pay.amount).toBe(3_000);
    expect(w1.pay.source).toBe("offer");
    expect(w1.province).toBe("BC");
    expect(w1.signingBonus).toBe(50_000);
  });

  it("offer: refuses a study term", () => {
    expect(() => applyChange(plan(), { type: "offer", term: "s1", pay: { amount: 1 } })).toThrow(
      ScenarioError,
    );
  });

  it("term-length: extending to 8 months pushes every later term back 4 months", () => {
    const next = applyChange(plan(), { type: "term-length", term: "w1", lengthMonths: 8 });
    expect(findTerm(next, "w1").lengthMonths).toBe(8);
    expect(findTerm(next, "s2").startMonth).toBe("2028-01");
    const f = facts(next);
    expect(f.endingMonth).toBe("2028-04");
  });

  it("offer with a new length uses the same shifting rule", () => {
    const next = applyChange(plan(), { type: "offer", term: "w1", lengthMonths: 8 });
    expect(findTerm(next, "s2").startMonth).toBe("2028-01");
  });

  it("spend: adds a one-time cost (always as money out)", () => {
    const next = applyChange(plan(), {
      type: "spend",
      month: "2027-06",
      amount: 120_000,
      label: "Laptop",
    });
    expect(next.oneTimeItems).toEqual([
      { id: "what-if-1", month: "2027-06", amount: -120_000, label: "Laptop" },
    ]);
    expect(compareFacts(facts(plan()), facts(next)).endingBalance).toBe(-120_000);
  });

  it("rejects changes that make the plan invalid", () => {
    expect(() => applyChange(plan(), { type: "rent", term: "w1", monthlyRent: -5 })).toThrow();
  });
});
