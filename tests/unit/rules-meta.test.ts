/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";
import { JURISDICTIONS, ruleMetaSchema, rulesFileName, type RuleMeta } from "@/engine/rules/meta";

const valid: RuleMeta = {
  jurisdiction: "ON",
  taxYear: 2026,
  source: "https://www.canada.ca/en/revenue-agency.html",
  checkedOn: "2026-12-20",
  status: "verified",
};

describe("ruleMetaSchema", () => {
  it("accepts complete, verified metadata", () => {
    expect(ruleMetaSchema.safeParse(valid).success).toBe(true);
  });

  it("accepts UNVERIFIED metadata when the note has a TODO", () => {
    const meta = { ...valid, status: "UNVERIFIED", note: "TODO: confirm against T4127 Jan 2027" };
    expect(ruleMetaSchema.safeParse(meta).success).toBe(true);
  });

  it("rejects UNVERIFIED metadata with no TODO", () => {
    expect(ruleMetaSchema.safeParse({ ...valid, status: "UNVERIFIED" }).success).toBe(false);
    expect(
      ruleMetaSchema.safeParse({ ...valid, status: "UNVERIFIED", note: "probably fine" }).success,
    ).toBe(false);
  });

  it.each([
    ["missing source", { source: undefined }],
    ["http (not https) source", { source: "http://www.canada.ca" }],
    ["not a URL", { source: "CRA website" }],
    ["unknown jurisdiction", { jurisdiction: "XX" }],
    ["fractional year", { taxYear: 2026.5 }],
    ["badly formatted date", { checkedOn: "Dec 20 2026" }],
    ["impossible date", { checkedOn: "2026-02-30" }],
    ["unknown status", { status: "probably" }],
    ["unexpected extra key", { sourceUrl: "https://example.com" }],
  ])("rejects %s", (_label, patch) => {
    expect(ruleMetaSchema.safeParse({ ...valid, ...patch }).success).toBe(false);
  });

  it("covers federal plus all 13 provinces and territories", () => {
    expect(JURISDICTIONS).toHaveLength(14);
    expect(rulesFileName("CA")).toBe("federal");
    expect(rulesFileName("ON")).toBe("on");
  });
});

/**
 * Every real rules file, found automatically, so a new file can't skip these checks.
 * There are none yet (tax rules arrive in Phase 2); this suite starts enforcing as soon as one exists.
 */
const rulesModules = import.meta.glob<{ meta?: unknown }>("../../src/engine/rules/*/*.ts", {
  eager: true,
});

describe("rules files on disk", () => {
  const today = new Date().toISOString().slice(0, 10);
  const entries = Object.entries(rulesModules).filter(([path]) => !path.endsWith(".test.ts"));

  it("all live in rules/<4-digit year>/", () => {
    for (const [path] of entries) {
      expect(path, path).toMatch(/\/rules\/\d{4}\/[a-z]+\.ts$/);
    }
  });

  it.each(entries)("%s exports valid meta matching its folder and file name", (path, mod) => {
    const parsed = ruleMetaSchema.safeParse(mod.meta);
    expect(parsed.success, `${path}: ${parsed.error?.message ?? ""}`).toBe(true);
    if (!parsed.success) return;

    const [, year, file] = /\/rules\/(\d{4})\/([a-z]+)\.ts$/.exec(path) ?? [];
    expect(parsed.data.taxYear, `${path}: taxYear must match folder`).toBe(Number(year));
    expect(rulesFileName(parsed.data.jurisdiction), `${path}: file name`).toBe(file);
    expect(parsed.data.checkedOn <= today, `${path}: checkedOn is in the future`).toBe(true);
  });
});
