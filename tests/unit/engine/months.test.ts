import { describe, expect, it } from "vitest";
import {
  addMonths,
  compareMonths,
  isYearMonth,
  monthLabel,
  MonthError,
  monthRange,
  monthsBetween,
  parseYearMonth,
  termLabel,
  yearMonth,
} from "@/engine/months";

describe("YearMonth parsing", () => {
  it("parses valid months", () => {
    expect(parseYearMonth("2027-01")).toEqual({ year: 2027, month: 1 });
    expect(isYearMonth("2027-12")).toBe(true);
  });
  it.each(["2027-13", "2027-00", "2027-1", "27-01", "2027/01", ""])("rejects %j", (v) => {
    expect(isYearMonth(v)).toBe(false);
    expect(() => parseYearMonth(v)).toThrow(MonthError);
  });
  it("builds months", () => {
    expect(yearMonth(2027, 5)).toBe("2027-05");
    expect(() => yearMonth(2027, 13)).toThrow(MonthError);
  });
});

describe("month arithmetic", () => {
  it("adds across year boundaries", () => {
    expect(addMonths("2027-11", 3)).toBe("2028-02");
    expect(addMonths("2027-01", -1)).toBe("2026-12");
    expect(addMonths("2027-01", 0)).toBe("2027-01");
  });
  it("measures the gap between months", () => {
    expect(monthsBetween("2027-09", "2028-01")).toBe(4);
    expect(monthsBetween("2028-01", "2027-09")).toBe(-4);
  });
  it("compares months", () => {
    expect(compareMonths("2027-01", "2027-02")).toBeLessThan(0);
    expect(compareMonths("2027-02", "2027-02")).toBe(0);
  });
  it("lists a range of months, e.g. an 8-month term over New Year", () => {
    expect(monthRange("2027-09", 8)).toEqual([
      "2027-09",
      "2027-10",
      "2027-11",
      "2027-12",
      "2028-01",
      "2028-02",
      "2028-03",
      "2028-04",
    ]);
    expect(monthRange("2027-09", 0)).toEqual([]);
  });
});

describe("labels", () => {
  it("labels months", () => {
    expect(monthLabel("2028-03")).toBe("Mar 2028");
  });
  it("labels terms with season names given as data", () => {
    expect(termLabel("2027-01")).toBe("Winter 2027");
    expect(termLabel("2027-05")).toBe("Summer 2027");
    expect(termLabel("2027-05", { 1: "Winter", 5: "Spring", 9: "Fall" })).toBe("Spring 2027");
    expect(termLabel("2027-03")).toBe("Mar 2027"); // unusual start month
  });
});
