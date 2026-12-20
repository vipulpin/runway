import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * A second line of defence (ESLint is the first): the engine stays pure (src/engine/README.md).
 * This scans the source text, so it also catches anything an eslint-disable comment would hide.
 */
const ENGINE_DIR = join(process.cwd(), "src", "engine");

const FORBIDDEN: { pattern: RegExp; why: string }[] = [
  { pattern: /from\s+["'](react|react-dom|next)(\/[^"']*)?["']/, why: "imports React or Next" },
  { pattern: /from\s+["']@\/(store|components|app|ai)(\/[^"']*)?["']/, why: "imports app code" },
  { pattern: /from\s+["']node:/, why: "imports a Node built-in" },
  { pattern: /["']use client["']/, why: 'is marked "use client"' },
  { pattern: /\bDate\.now\s*\(/, why: "reads the clock (Date.now)" },
  { pattern: /new\s+Date\s*\(\s*\)/, why: "reads the clock (new Date())" },
  { pattern: /\bMath\.random\s*\(/, why: "uses randomness" },
  { pattern: /\bfetch\s*\(/, why: "makes network calls" },
  {
    pattern: /\b(window|document|localStorage|sessionStorage|navigator)\s*[.[]/,
    why: "uses browser globals",
  },
  { pattern: /\bprocess\.env\b/, why: "reads environment variables" },
];

function engineSourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return engineSourceFiles(full);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [full] : [];
  });
}

function violations(source: string): string[] {
  return FORBIDDEN.filter(({ pattern }) => pattern.test(source)).map(({ why }) => why);
}

describe("engine purity", () => {
  it("finds the engine source files", () => {
    expect(engineSourceFiles(ENGINE_DIR).length).toBeGreaterThan(0);
  });

  it.each(engineSourceFiles(ENGINE_DIR).map((f) => [relative(process.cwd(), f), f]))(
    "%s has no side effects or app imports",
    (_name, file) => {
      expect(violations(readFileSync(file, "utf8"))).toEqual([]);
    },
  );

  // Make sure the patterns themselves work, so a typo can't silently disable this test.
  it.each([
    ['import { useState } from "react";', "imports React or Next"],
    ["import x from 'next/navigation';", "imports React or Next"],
    ['import { usePlan } from "@/store/plan";', "imports app code"],
    ['import fs from "node:fs";', "imports a Node built-in"],
    ["const t = Date.now();", "reads the clock (Date.now)"],
    ["const d = new Date();", "reads the clock (new Date())"],
    ["const r = Math.random();", "uses randomness"],
    ["await fetch(url);", "makes network calls"],
    ['localStorage.getItem("x");', "uses browser globals"],
    ["const k = process.env.KEY;", "reads environment variables"],
  ])("detects: %s", (source, why) => {
    expect(violations(source)).toContain(why);
  });

  it.each([
    'import { z } from "zod";',
    'import { toCents } from "@/lib/money";',
    'const d = new Date("2027-05-01");',
    "const windowStart = 3;",
  ])("allows: %s", (source) => {
    expect(violations(source)).toEqual([]);
  });
});
