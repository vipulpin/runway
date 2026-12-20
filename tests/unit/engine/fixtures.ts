import type { PlanInput } from "@/engine/schema";

/** Small, readable plans for tests. Amounts are in cents: 90_000 = $900. */
export function basePlan(overrides: Partial<PlanInput> = {}): PlanInput {
  return {
    schemaVersion: 1,
    startingBalance: 300_000,
    defaults: { monthlyRent: 90_000, monthlyLiving: 50_000 },
    homeProvince: "ON",
    terms: [
      {
        kind: "study",
        id: "s1",
        startMonth: "2027-01",
        lengthMonths: 4,
        tuition: 450_000,
        monthlyRent: 90_000,
      },
      {
        kind: "work",
        id: "w1",
        startMonth: "2027-05",
        lengthMonths: 4,
        province: "ON",
        pay: { type: "hourly", amount: 2_500, hoursPerWeek: 40, frequency: "biweekly" },
        monthlyRent: 120_000,
      },
      {
        kind: "study",
        id: "s2",
        startMonth: "2027-09",
        lengthMonths: 4,
        tuition: 450_000,
        monthlyRent: 90_000,
      },
    ],
    ...overrides,
  };
}
