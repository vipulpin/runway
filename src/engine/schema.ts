import { z } from "zod";
import { isYearMonth, monthsBetween, addMonths } from "./months";

/** The 13 provinces and territories (tax residence, work location). */
export const PROVINCES = [
  "AB",
  "BC",
  "MB",
  "NB",
  "NL",
  "NS",
  "NT",
  "NU",
  "ON",
  "PE",
  "QC",
  "SK",
  "YT",
] as const;
export type Province = (typeof PROVINCES)[number];

export const PAY_FREQUENCIES = ["weekly", "biweekly", "semimonthly", "monthly"] as const;
export type PayFrequency = (typeof PAY_FREQUENCIES)[number];

/** Pay periods in a year for each frequency (as used by CRA payroll formulas). */
export const PERIODS_PER_YEAR: Readonly<Record<PayFrequency, number>> = {
  weekly: 52,
  biweekly: 26,
  semimonthly: 24,
  monthly: 12,
};

/** Upper bound for any single amount: $10 million. Catches typos like an extra few zeros. */
const MAX_CENTS = 1_000_000_000;

const cents = z.int().min(0).max(MAX_CENTS);
const signedCents = z.int().min(-MAX_CENTS).max(MAX_CENTS);
const yearMonth = z.string().refine(isYearMonth, "Use a YYYY-MM month, e.g. 2027-05");
const id = z.string().min(1).max(64);
const text = z.string().trim().max(120);

export const paySchema = z.object({
  type: z.enum(["hourly", "salary"]).default("hourly"),
  /** Hourly: cents per hour. Salary: cents per year. */
  amount: cents,
  hoursPerWeek: z.number().min(0).max(80).default(37.5),
  frequency: z.enum(PAY_FREQUENCIES).default("biweekly"),
  /** Where the amount came from; shown as a label so estimates are never mistaken for offers. */
  source: z.enum(["offer", "school", "jobbank", "minimum"]).default("offer"),
});

export const workTermSchema = z.object({
  kind: z.literal("work"),
  id,
  startMonth: yearMonth,
  lengthMonths: z.int().min(1).max(24),
  roleTitle: text.optional(),
  roleCategory: text.optional(),
  company: text.optional(),
  city: text.optional(),
  province: z.enum(PROVINCES),
  workMode: z.enum(["onsite", "hybrid", "remote"]).default("onsite"),
  pay: paySchema,
  /** Weeks actually worked. Default: lengthMonths × 52 / 12, rounded (4 months → 17 weeks). */
  weeksWorked: z.int().min(1).max(104).optional(),
  /** If false, vacation pay (a provincial % from the rules files) is added on top of pay. */
  vacationPayIncluded: z.boolean().default(true),
  signingBonus: cents.default(0),
  relocation: cents.default(0),
  housingStipendMonthly: cents.default(0),
  monthlyRent: cents,
  /** Food, transit, phone... Falls back to the plan default. */
  monthlyLiving: cents.optional(),
  keepStudyLease: z.boolean().default(false),
  /** Rent still paid in the study city. Falls back to the previous study term's rent. */
  studyLeaseRent: cents.optional(),
  movingCost: cents.default(0),
  status: z.enum(["searching", "offer", "accepted", "completed"]).default("searching"),
});

export const studyTermSchema = z.object({
  kind: z.literal("study"),
  id,
  startMonth: yearMonth,
  lengthMonths: z.int().min(1).max(24),
  city: text.optional(),
  province: z.enum(PROVINCES).optional(),
  tuition: cents.default(0),
  /** "typed" = the student's own number; "statcan" = an average from Statistics Canada (estimate). */
  tuitionSource: z.enum(["typed", "statcan"]).default("typed"),
  /** "first-month": all tuition and fees due in the first month; "spread": split across the term. */
  tuitionTiming: z.enum(["first-month", "spread"]).default("first-month"),
  /** Compulsory fees on top of tuition (athletics, health plan, student union). Paid with tuition. */
  fees: cents.default(0),
  /** Where the student lives this term. "residence" usually means a meal plan too. */
  housing: z.enum(["residence", "off-campus", "home"]).optional(),
  /** Residence and meal plan, billed once at the start of the term. */
  residenceFee: cents.default(0),
  /** Textbooks and supplies, bought at the start of the term. */
  books: cents.default(0),
  monthlyRent: cents,
  monthlyLiving: cents.optional(),
  partTimeIncomeMonthly: cents.default(0),
  /** Received in the first month of the term. */
  scholarships: cents.default(0),
  /** Received in the first month of the term. Older plans put all aid here; it counts as a grant. */
  studentAid: cents.default(0),
  /** Student aid grants this term (money you don't pay back), paid in the first month. */
  aidGrant: cents.default(0),
  /** Student loans this term (paid back after school), paid in the first month. */
  aidLoan: cents.default(0),
});

export const termSchema = z.discriminatedUnion("kind", [workTermSchema, studyTermSchema]);

export const oneTimeItemSchema = z.object({
  id,
  month: yearMonth,
  /** Positive = money in, negative = money out. */
  amount: signedCents,
  label: z.string().trim().min(1).max(80),
});

export const PLAN_SCHEMA_VERSION = 1;

export const planSchema = z
  .object({
    schemaVersion: z.literal(PLAN_SCHEMA_VERSION),
    startingBalance: signedCents,
    /** Used for months between terms, and when a term doesn't set its own value. */
    defaults: z.object({ monthlyRent: cents, monthlyLiving: cents }),
    /** Province of residence, for terms that don't say (tax uses residence on Dec 31). */
    homeProvince: z.enum(PROVINCES),
    /** Term label names by start month, e.g. { 1: "Winter", 5: "Spring", 9: "Fall" }. */
    seasonNames: z.record(z.string(), z.string().max(20)).optional(),
    /**
     * Province of residence on December 31 for specific years, when it differs from homeProvince.
     * Keys are years ("2027"). A work term elsewhere doesn't change this unless the student moved.
     */
    residenceByYear: z.record(z.string().regex(/^\d{4}$/), z.enum(PROVINCES)).default({}),
    /** Unused tuition amounts carried in from returns filed before the plan starts. */
    tuitionCarryForward: z
      .object({ federal: cents.default(0), provincial: cents.default(0) })
      .default({ federal: 0, provincial: 0 }),
    /** Month (1–12) of the following year when a tax refund or balance owing lands. */
    refundMonth: z.int().min(1).max(12).default(5),
    /**
     * The Ontario (interest-bearing) part of student loans, 0–1, from the student's OSAP notice.
     * When missing, an estimate from rules/student-aid.ts is used and labelled.
     */
    ontarioLoanShare: z.number().min(0).max(1).optional(),
    terms: z.array(termSchema).min(1).max(40),
    oneTimeItems: z.array(oneTimeItemSchema).max(200).default([]),
  })
  .superRefine((plan, ctx) => {
    const ids = new Set<string>();
    plan.terms.forEach((term, i) => {
      if (ids.has(term.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["terms", i, "id"],
          message: `Duplicate term id ${term.id}`,
        });
      }
      ids.add(term.id);
      const prev = plan.terms[i - 1];
      // Skip the order check if a month is malformed: that field already has its own error.
      if (prev && isYearMonth(prev.startMonth) && isYearMonth(term.startMonth)) {
        const prevEnd = addMonths(prev.startMonth, prev.lengthMonths);
        if (monthsBetween(prevEnd, term.startMonth) < 0) {
          ctx.addIssue({
            code: "custom",
            path: ["terms", i, "startMonth"],
            message: "Terms must be in order and can't overlap.",
          });
        }
      }
    });
  });

export type Pay = z.infer<typeof paySchema>;
export type WorkTerm = z.infer<typeof workTermSchema>;
export type StudyTerm = z.infer<typeof studyTermSchema>;
export type Term = z.infer<typeof termSchema>;
export type OneTimeItem = z.infer<typeof oneTimeItemSchema>;
/** A validated plan, with defaults filled in. */
export type Plan = z.infer<typeof planSchema>;
/** What callers may pass in: optional fields can be left out. */
export type PlanInput = z.input<typeof planSchema>;

export class PlanError extends Error {}

/** Validate and fill defaults. Throws PlanError with a readable message. */
export function parsePlan(input: unknown): Plan {
  const result = planSchema.safeParse(input);
  if (!result.success) {
    const message = result.error.issues
      .map((issue) => `${issue.path.join(".") || "plan"}: ${issue.message}`)
      .join("; ");
    throw new PlanError(message);
  }
  return result.data;
}
