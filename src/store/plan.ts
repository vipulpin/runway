"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { PlanInput, Term } from "@/engine/schema";
import {
  EMPTY_PLAN_STATE,
  migratePlanState,
  PLAN_STATE_VERSION,
  type Profile,
  type SavedPlanState,
} from "./plan-schema";

interface PlanState extends SavedPlanState {
  /** True once saved data has been read from the browser (so "no plan yet" isn't shown early). */
  hydrated: boolean;
  setPlan: (plan: PlanInput, profile?: Profile) => void;
  updatePlan: (change: (plan: PlanInput) => PlanInput) => void;
  updateTerm: (termId: string, change: (term: Term) => Term) => void;
  reset: () => void;
}

export const usePlanStore = create<PlanState>()(
  persist(
    (set) => ({
      ...EMPTY_PLAN_STATE,
      hydrated: false,
      setPlan: (plan, profile) => set((s) => ({ plan, profile: profile ?? s.profile })),
      updatePlan: (change) => set((s) => (s.plan ? { plan: change(s.plan) } : s)),
      updateTerm: (termId, change) =>
        set((s) =>
          s.plan
            ? {
                plan: {
                  ...s.plan,
                  terms: s.plan.terms.map((t) =>
                    t.id === termId ? (change(t as Term) as typeof t) : t,
                  ),
                },
              }
            : s,
        ),
      reset: () => set({ ...EMPTY_PLAN_STATE }),
    }),
    {
      name: "runway:plan",
      version: PLAN_STATE_VERSION,
      storage: createJSONStorage(() => window.localStorage),
      partialize: ({ plan, profile }) => ({ plan, profile }),
      migrate: (persisted) => migratePlanState(persisted),
      merge: (persisted, current) => ({ ...current, ...migratePlanState(persisted) }),
      onRehydrateStorage: () => () => usePlanStore.setState({ hydrated: true }),
      skipHydration: true,
    },
  ),
);
