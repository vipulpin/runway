import { z } from "zod";
import { type PlanInput, planSchema, PROVINCES } from "@/engine/schema";

/**
 * The saved plan (browser storage only; docs/01 privacy). Kept separate from the store so the
 * migration can be tested without a browser. A saved plan that no longer validates is dropped
 * rather than crashing the app; the export file (Phase 5) is the user's backup.
 */
export const PLAN_STATE_VERSION = 1;

const money = z.int().min(-1_000_000_000).max(1_000_000_000);

/** The answers from the setup flow, so it can reopen prefilled from the Profile page. */
export const setupSchema = z.object({
  province: z.enum(PROVINCES),
  startMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  pattern: z
    .array(z.enum(["study", "work"]))
    .min(1)
    .max(16),
  housingByYear: z.array(z.enum(["residence", "off-campus", "home"])).max(8),
  costs: z.object({
    tuitionPerTerm: money,
    feesPerTerm: money,
    booksPerTerm: money,
    residencePerTerm: money,
    rentMonthly: money,
    groceriesMonthly: money,
    everydayMonthly: money,
  }),
  /** Cents an hour; null = use the Job Bank estimate. */
  hourlyPay: money.nullable(),
  /** Hours a week at co-op jobs. */
  hoursPerWeek: z.number().min(1).max(80).default(37.5),
  startingBalance: money,
  /** OSAP or other student aid per study term; null = not getting any. */
  aid: z.object({ grant: money, loan: money }).nullable().default(null),
});

export type Setup = z.infer<typeof setupSchema>;

export const profileSchema = z.object({
  schoolId: z.string().max(64).optional(),
  programAreaId: z.string().max(64).optional(),
  /** The program name as the student typed it, e.g. "Commerce". */
  program: z.string().max(120).optional(),
  rentCity: z.string().max(120).optional(),
  setup: setupSchema.optional(),
});

export type Profile = z.infer<typeof profileSchema>;

export interface SavedPlanState {
  plan: PlanInput | null;
  profile: Profile;
}

export const EMPTY_PLAN_STATE: SavedPlanState = { plan: null, profile: {} };

export function migratePlanState(persisted: unknown): SavedPlanState {
  if (!persisted || typeof persisted !== "object") return { ...EMPTY_PLAN_STATE };
  const raw = persisted as Record<string, unknown>;
  const plan = planSchema.safeParse(raw.plan);
  const profile = profileSchema.safeParse(raw.profile ?? {});
  return {
    // Store the input form (defaults filled in), which is also valid input next time.
    plan: plan.success ? (plan.data as PlanInput) : null,
    profile: profile.success ? profile.data : {},
  };
}
