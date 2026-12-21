import { describe, expect, it } from "vitest";
import { MAX_SCENARIOS, migrateScenarios } from "@/store/scenarios-schema";
import { basePlan } from "./engine/fixtures";

const saved = (id: string) => ({
  id,
  name: `Scenario ${id}`,
  savedAt: "2027-01-05T12:00:00.000Z",
  plan: basePlan(),
});

describe("migrateScenarios", () => {
  it("keeps valid scenarios and drops broken ones one by one", () => {
    const out = migrateScenarios({
      scenarios: [saved("a"), { id: "b", plan: "nope" }, saved("c")],
    });
    expect(out.map((s) => s.id)).toEqual(["a", "c"]);
  });

  it("returns an empty list for garbage", () => {
    expect(migrateScenarios(null)).toEqual([]);
    expect(migrateScenarios({ scenarios: "x" })).toEqual([]);
  });

  it("keeps at most MAX_SCENARIOS", () => {
    const many = Array.from({ length: MAX_SCENARIOS + 5 }, (_, i) => saved(String(i)));
    expect(migrateScenarios({ scenarios: many })).toHaveLength(MAX_SCENARIOS);
  });
});
