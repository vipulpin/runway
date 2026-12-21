import { describe, expect, it } from "vitest";
import { matchProgram, matchProgramParts, PROGRAM_SUGGESTIONS } from "@/data/programs";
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
      const m = matchProgramParts(name)[0]!;
      expect(m.matched, name).toBe(true);
      expect(fields.has(m.fieldOfStudy), `${name} -> ${m.fieldOfStudy}`).toBe(true);
    }
  });
});

describe("matchProgramParts", () => {
  const fields = (name: string) => matchProgramParts(name).map((m) => m.fieldOfStudy);

  it("splits a double degree into both subjects, first named first", () => {
    const parts = matchProgramParts("Business Administration and Mathematics (double degree)");
    expect(parts.map((p) => p.areaId)).toEqual(["business", "math"]);
    expect(fields("Computer Science + Business")).toHaveLength(2);
    expect(fields("BBA/BMath")).toHaveLength(2);
  });

  it("puts a major first and ignores minors and options", () => {
    const parts = matchProgramParts("Honours Arts, Major in Economics, Minor in Music");
    expect(parts[0]!.roleCategory).toBe(matchProgram("Economics").roleCategory);
    expect(parts).toHaveLength(1);
    expect(matchProgramParts("Engineering, Option in Entrepreneurship")[0]!.areaId).toBe(
      matchProgram("Engineering").areaId,
    );
  });

  it("keeps one match when both parts are the same field", () => {
    const parts = matchProgramParts("Honours Mathematics, Major in Actuarial Science");
    expect(parts).toHaveLength(1);
    expect(parts[0]!.roleCategory).toBe("math-actuarial");
  });

  it("matches accountancy", () => {
    expect(matchProgramParts("Mathematics and Chartered Professional Accountancy")).toHaveLength(2);
  });

  it("falls back to the whole name", () => {
    expect(matchProgramParts("Zzz")[0]!.matched).toBe(false);
    expect(matchProgramParts("")[0]!.matched).toBe(false);
  });
});
