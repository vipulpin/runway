import { describe, expect, it } from "vitest";
import { matchProgram, PROGRAM_SUGGESTIONS } from "@/data/programs";
import tuition from "@/data/tuition_by_province_field.json";

describe("matchProgram", () => {
  it.each([
    ["Commerce", "Business, management and public administration", "business-analysis"],
    ["BBA", "Business, management and public administration", "business-analysis"],
    ["Software Engineering", "Engineering", "software"],
    ["Computer Science", "Mathematics, computer and information sciences", "software"],
    ["CS", "Mathematics, computer and information sciences", "software"],
    ["Computer Engineering", "Engineering", "engineering-electrical"],
    ["Mechatronics", "Engineering", "engineering-mechanical"],
    [
      "Accounting and Financial Management",
      "Business, management and public administration",
      "accounting",
    ],
    ["Actuarial Science", "Mathematics, computer and information sciences", "math-actuarial"],
    ["Financial Mathematics", "Mathematics, computer and information sciences", "finance"],
    ["Kinesiology", "Other health, parks, recreation and fitness", "science-lab"],
    ["Political Science", "Social and behavioural sciences, and legal studies", "policy-research"],
    ["Biology", "Physical and life sciences and technologies", "science-lab"],
    [
      "User Experience Design",
      "Visual and performing arts, and communications technologies",
      "design",
    ],
  ])("%s", (name, field, role) => {
    expect(matchProgram(name)).toMatchObject({
      fieldOfStudy: field,
      roleCategory: role,
      matched: true,
    });
  });

  it("short keywords only match whole words", () => {
    // "it" inside "Digital" or "cs" inside "Physics" mustn't count.
    expect(matchProgram("Physics").roleCategory).toBe("science-lab");
    expect(matchProgram("Digital Arts").roleCategory).toBe("design");
  });

  it("falls back to the all-programs average", () => {
    expect(matchProgram("Zzz")).toMatchObject({
      fieldOfStudy: "Total, field of study",
      matched: false,
    });
    expect(matchProgram("  ").matched).toBe(false);
  });

  it("every suggestion matches a field Statistics Canada publishes", () => {
    const fields = new Set(tuition.rows.map((r) => r.fieldOfStudy));
    for (const name of PROGRAM_SUGGESTIONS) {
      const m = matchProgram(name);
      expect(m.matched, name).toBe(true);
      expect(fields.has(m.fieldOfStudy), `${name} -> ${m.fieldOfStudy}`).toBe(true);
    }
  });
});
