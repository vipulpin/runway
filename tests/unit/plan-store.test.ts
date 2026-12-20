import { describe, expect, it } from "vitest";
import { parsePlan } from "@/engine/schema";
import { migratePlanState } from "@/store/plan-schema";
import { basePlan } from "./engine/fixtures";

describe("migratePlanState", () => {
  it("keeps a valid saved plan and profile", () => {
    const state = migratePlanState({ plan: basePlan(), profile: { schoolId: "waterloo" } });
    expect(state.plan).toEqual(parsePlan(basePlan()));
    expect(state.profile).toEqual({ schoolId: "waterloo" });
  });

  it("drops a corrupted plan instead of crashing", () => {
    expect(migratePlanState({ plan: { terms: "nope" } }).plan).toBeNull();
    expect(migratePlanState("garbage")).toEqual({ plan: null, profile: {} });
    expect(migratePlanState(null)).toEqual({ plan: null, profile: {} });
  });

  it("drops a bad profile but keeps the plan", () => {
    const state = migratePlanState({ plan: basePlan(), profile: { schoolId: 42 } });
    expect(state.plan).not.toBeNull();
    expect(state.profile).toEqual({});
  });
});
