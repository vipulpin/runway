import { describe, expect, it } from "vitest";
import { parsePlan } from "@/engine/schema";
import { exportPlanFile, importPlanFile, planFileName } from "@/lib/plan-file";
import { basePlan } from "./engine/fixtures";

const day = new Date("2026-12-20T12:00:00Z");

describe("plan file", () => {
  it("round-trips a plan and profile", () => {
    const state = { plan: parsePlan(basePlan()), profile: { schoolId: "laurier" } };
    const result = importPlanFile(exportPlanFile(state, day));
    expect(result).toEqual({ ok: true, state });
  });

  it("names the file by date", () => {
    expect(planFileName(day)).toBe("runway-plan-2026-12-20.json");
  });

  it.each([
    ["not json", "{", /valid JSON/],
    ["another app's file", JSON.stringify({ kind: "other" }), /isn't a Runway plan/],
    ["a future version", JSON.stringify({ kind: "runway-plan", version: 99 }), /different version/],
    [
      "a damaged plan",
      JSON.stringify({ kind: "runway-plan", version: 1, plan: { terms: [] } }),
      /damaged/,
    ],
  ])("rejects %s with a plain message", (_, text, message) => {
    const result = importPlanFile(text);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(message);
  });

  it("rejects huge files", () => {
    expect(importPlanFile("x".repeat(1_000_001)).ok).toBe(false);
  });
});
