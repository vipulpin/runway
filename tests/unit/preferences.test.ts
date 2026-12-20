import { describe, expect, it } from "vitest";
import {
  DEFAULT_PREFERENCES,
  migratePreferences,
  preferencesSchema,
} from "@/store/preferences-schema";

describe("migratePreferences", () => {
  it("keeps valid saved preferences", () => {
    expect(migratePreferences({ motion: "reduce" })).toEqual({ motion: "reduce" });
  });

  it.each([
    ["nothing saved", undefined],
    ["null", null],
    ["a string", "reduce"],
    ["an array", ["reduce"]],
    ["an empty object", {}],
  ])("falls back to defaults when storage holds %s", (_label, persisted) => {
    expect(migratePreferences(persisted)).toEqual(DEFAULT_PREFERENCES);
  });

  it("rejects an unknown motion value instead of trusting it", () => {
    // e.g. someone edits localStorage, or an older build saved "full"
    expect(migratePreferences({ motion: "full" })).toEqual(DEFAULT_PREFERENCES);
  });

  it("drops unknown extra keys", () => {
    expect(migratePreferences({ motion: "reduce", theme: "dark" })).toEqual({ motion: "reduce" });
  });

  it("always returns something the schema accepts", () => {
    for (const input of [undefined, {}, { motion: "reduce" }, { motion: 42 }]) {
      expect(preferencesSchema.safeParse(migratePreferences(input)).success).toBe(true);
    }
  });

  it("returns a fresh object, so callers can't mutate the defaults", () => {
    const result = migratePreferences(undefined);
    expect(result).not.toBe(DEFAULT_PREFERENCES);
  });
});
