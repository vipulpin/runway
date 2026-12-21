import { describe, expect, it } from "vitest";
import { upcomingTermStarts } from "@/components/first-run/start-terms";

describe("upcomingTermStarts", () => {
  it("offers the term in progress and the next ones", () => {
    expect(upcomingTermStarts(new Date(2026, 11, 20), 3)).toEqual([
      "2026-09",
      "2027-01",
      "2027-05",
    ]);
    expect(upcomingTermStarts(new Date(2027, 0, 1), 2)).toEqual(["2027-01", "2027-05"]);
    expect(upcomingTermStarts(new Date(2027, 4, 31), 1)).toEqual(["2027-05"]);
  });
});
