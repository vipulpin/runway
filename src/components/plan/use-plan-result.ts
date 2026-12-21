"use client";

import { useMemo } from "react";
import { type AccuracyCard, accuracyCards } from "@/engine/accuracy";
import { type PlanResult, runPlan } from "@/engine/plan";
import { type Plan, planSchema } from "@/engine/schema";
import { type StudentAidNotice, studentAidNotices } from "@/engine/student-aid";
import { usePlanStore } from "@/store/plan";

export type PlanView =
  | { status: "loading" }
  | { status: "empty" }
  | { status: "error"; message: string }
  | {
      status: "ready";
      plan: Plan;
      result: PlanResult;
      cards: AccuracyCard[];
      aid: StudentAidNotice[];
    };

/** The saved plan, validated and run through the engine. Re-runs only when the plan changes. */
export function usePlanView(): PlanView {
  const hydrated = usePlanStore((s) => s.hydrated);
  const input = usePlanStore((s) => s.plan);
  return useMemo<PlanView>(() => {
    if (!hydrated) return { status: "loading" };
    if (!input) return { status: "empty" };
    const parsed = planSchema.safeParse(input);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return { status: "error", message: issue?.message ?? "This plan has a problem." };
    }
    try {
      const result = runPlan(parsed.data);
      return {
        status: "ready",
        plan: parsed.data,
        result,
        cards: accuracyCards(parsed.data),
        aid: studentAidNotices(parsed.data),
      };
    } catch (err) {
      return {
        status: "error",
        message: err instanceof Error ? err.message : "This plan couldn't be calculated.",
      };
    }
  }, [hydrated, input]);
}

export function seasonsOf(plan: Plan) {
  return plan.seasonNames;
}
