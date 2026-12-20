import { z } from "zod";
import { type PlanInput, planSchema } from "@/engine/schema";

/**
 * The saved plan (browser storage only; docs/01 privacy). Kept separate from the store so the
 * migration can be tested without a browser. A saved plan that no longer validates is dropped
 * rather than crashing the app; the export file (Phase 5) is the user's backup.
 */
export const PLAN_STATE_VERSION = 1;

export const profileSchema = z.object({
  schoolId: z.string().max(64).optional(),
  programAreaId: z.string().max(64).optional(),
  rentCity: z.string().max(120).optional(),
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
