import { describe, expect, it } from "vitest";
import { runTool, TOOL_DECLARATIONS } from "@/ai/tools";
import { runPlan } from "@/engine/plan";
import { parsePlan } from "@/engine/schema";
import { basePlan } from "../engine/fixtures";

const plan = parsePlan(basePlan());

describe("tool declarations", () => {
  it("declares all five tools with JSON Schema parameters", () => {
    expect(TOOL_DECLARATIONS.map((t) => t.name)).toEqual([
      "run_rent_scenario",
      "run_offer_scenario",
      "run_spend_scenario",
      "run_term_length_scenario",
      "explain_term",
    ]);
    for (const t of TOOL_DECLARATIONS) {
      expect(t.description.length).toBeGreaterThan(10);
      expect(t.parametersJsonSchema).toMatchObject({ type: "object" });
      expect(t.parametersJsonSchema).not.toHaveProperty("$schema");
    }
  });
});

describe("runTool", () => {
  it("rent: changes only that term, and reports before and after", () => {
    const out = runTool(plan, "run_rent_scenario", { term: "Summer 2027", monthlyRent: 1500 });
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.scenario?.terms[1]?.monthlyRent).toBe(150_000);
    expect(plan.terms[1]?.monthlyRent).toBe(120_000); // original untouched
    const after = runPlan(out.scenario!).facts;
    expect(after.endingBalance).toBe(runPlan(plan).facts.endingBalance - 4 * 30_000);
    expect(out.changes).toEqual(["Summer 2027", "$1,500 rent"]);
    expect(out.template).toContain("$1,500 a month in Summer 2027");
  });

  it("accepts the term id too, and is case-insensitive", () => {
    expect(runTool(plan, "run_rent_scenario", { term: "w1", monthlyRent: 1000 }).ok).toBe(true);
    expect(runTool(plan, "run_rent_scenario", { term: "summer 2027", monthlyRent: 1000 }).ok).toBe(
      true,
    );
  });

  it("offer: sets pay from dollars, as an offer", () => {
    const out = runTool(plan, "run_offer_scenario", {
      term: "Summer 2027",
      payType: "hourly",
      payAmount: 30.5,
      hoursPerWeek: 35,
      signingBonus: 1000,
    });
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    const work = out.scenario?.terms[1];
    expect(work?.kind === "work" && work.pay).toMatchObject({
      type: "hourly",
      amount: 3_050,
      hoursPerWeek: 35,
      source: "offer",
    });
    expect(work?.kind === "work" && work.signingBonus).toBe(100_000);
    expect(out.changes).toContain("$30.50 an hour");
  });

  it("offer: a study term can't take an offer", () => {
    const out = runTool(plan, "run_offer_scenario", {
      term: "Winter 2027",
      payType: "hourly",
      payAmount: 25,
    });
    expect(out).toMatchObject({ ok: false });
    expect(!out.ok && out.error).toMatch(/study term/);
  });

  it("offer: rejects an hourly rate that's really a salary", () => {
    const out = runTool(plan, "run_offer_scenario", {
      term: "Summer 2027",
      payType: "hourly",
      payAmount: 60_000,
    });
    expect(out.ok).toBe(false);
  });

  it("spend: adds a one-time cost in the term's first month", () => {
    const out = runTool(plan, "run_spend_scenario", {
      term: "Fall 2027",
      oneTimeCost: 2000,
      label: "laptop",
    });
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.scenario?.oneTimeItems).toEqual([
      expect.objectContaining({ month: "2027-09", amount: -200_000, label: "laptop" }),
    ]);
  });

  it("term length: later terms move", () => {
    const out = runTool(plan, "run_term_length_scenario", {
      term: "Summer 2027",
      termLengthMonths: 8,
    });
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.scenario?.terms[2]?.startMonth).toBe("2028-01");
  });

  it("explain_term: month rows for that term, formatted", () => {
    const out = runTool(plan, "explain_term", { term: "Summer 2027" });
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.scenario).toBeUndefined();
    const months = out.facts.months as { month: string; balance: string }[];
    expect(months.map((m) => m.month)).toEqual([
      "May 2027",
      "June 2027",
      "July 2027",
      "August 2027",
    ]);
    expect(months[0]?.balance).toMatch(/^-?\$/);
  });

  it("unknown tool, unknown term and bad arguments give plain errors", () => {
    expect(runTool(plan, "delete_everything", {})).toMatchObject({ ok: false });
    const missing = runTool(plan, "explain_term", { term: "Summer 2031" });
    expect(!missing.ok && missing.error).toMatch(/No term called/);
    expect(
      runTool(plan, "run_rent_scenario", { term: "Summer 2027", monthlyRent: -5 }),
    ).toMatchObject({ ok: false });
    expect(runTool(plan, "run_rent_scenario", "not an object")).toMatchObject({ ok: false });
  });
});
