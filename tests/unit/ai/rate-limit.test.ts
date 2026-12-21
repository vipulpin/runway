import { describe, expect, it } from "vitest";
import { createRateLimiter } from "@/ai/rate-limit";

describe("createRateLimiter", () => {
  it("allows up to the limit per window, per key", () => {
    let t = 0;
    const allow = createRateLimiter({ limit: 2, windowMs: 1000, now: () => t });
    expect([allow("a"), allow("a"), allow("a"), allow("b")]).toEqual([true, true, false, true]);
    t = 999;
    expect(allow("a")).toBe(false);
    t = 1000;
    expect(allow("a")).toBe(true);
  });

  it("forgets the oldest keys past maxKeys", () => {
    const allow = createRateLimiter({ limit: 1, windowMs: 1000, maxKeys: 2, now: () => 0 });
    allow("a");
    allow("b");
    allow("c"); // drops "a"
    expect(allow("a")).toBe(true);
    expect(allow("c")).toBe(false);
  });
});
