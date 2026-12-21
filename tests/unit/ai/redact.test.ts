import { describe, expect, it } from "vitest";
import { redactForAi } from "@/ai/redact";
import { basePlan } from "../engine/fixtures";

describe("redactForAi", () => {
  it("drops role titles, company names and the student's own labels", () => {
    const plan = basePlan({
      oneTimeItems: [{ id: "o1", month: "2027-03", amount: -50_000, label: "Priya's birthday" }],
    });
    const work = plan.terms[1]!;
    if (work.kind === "work") Object.assign(work, { roleTitle: "Analyst", company: "Maple Bank" });
    const out = redactForAi(plan);
    const text = JSON.stringify(out);
    expect(text).not.toMatch(/Analyst|Maple Bank|Priya/);
    expect(out.oneTimeItems?.[0]).toMatchObject({ amount: -50_000, label: "one-time item" });
    // Everything the engine needs stays.
    expect(out.terms[1]).toMatchObject({ kind: "work", pay: work.kind === "work" ? work.pay : {} });
    expect(plan.terms[1]).toHaveProperty("company", "Maple Bank"); // original untouched
  });
});
