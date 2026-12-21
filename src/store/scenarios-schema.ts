import { z } from "zod";
import { type PlanInput, planSchema } from "@/engine/schema";

/**
 * Saved scenarios: whole copies of a plan with one or more what-if changes, kept in this browser
 * only. A saved scenario that no longer validates is dropped on its own; the rest are kept.
 */
export const SCENARIOS_VERSION = 1;
export const MAX_SCENARIOS = 20;

export const savedScenarioSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(120),
  /** ISO date-time, set by the browser when saved. */
  savedAt: z.string().max(40),
  plan: planSchema,
});

export interface SavedScenario {
  id: string;
  name: string;
  savedAt: string;
  plan: PlanInput;
}

export function migrateScenarios(persisted: unknown): SavedScenario[] {
  const list =
    persisted && typeof persisted === "object"
      ? (persisted as { scenarios?: unknown }).scenarios
      : undefined;
  if (!Array.isArray(list)) return [];
  return list
    .flatMap((item) => {
      const parsed = savedScenarioSchema.safeParse(item);
      return parsed.success ? [{ ...parsed.data, plan: parsed.data.plan as PlanInput }] : [];
    })
    .slice(0, MAX_SCENARIOS);
}
