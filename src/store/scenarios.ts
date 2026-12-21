"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { PlanInput } from "@/engine/schema";
import {
  MAX_SCENARIOS,
  migrateScenarios,
  SCENARIOS_VERSION,
  type SavedScenario,
} from "./scenarios-schema";

interface ScenarioState {
  scenarios: SavedScenario[];
  hydrated: boolean;
  /** Newest first. The oldest is dropped past MAX_SCENARIOS. Returns the new id. */
  save: (name: string, plan: PlanInput) => string;
  remove: (id: string) => void;
  clear: () => void;
}

export const useScenarioStore = create<ScenarioState>()(
  persist(
    (set) => ({
      scenarios: [],
      hydrated: false,
      save: (name, plan) => {
        const id = crypto.randomUUID();
        const saved = { id, name, plan, savedAt: new Date().toISOString() };
        set((s) => ({ scenarios: [saved, ...s.scenarios].slice(0, MAX_SCENARIOS) }));
        return id;
      },
      remove: (id) => set((s) => ({ scenarios: s.scenarios.filter((x) => x.id !== id) })),
      clear: () => set({ scenarios: [] }),
    }),
    {
      name: "runway:scenarios",
      version: SCENARIOS_VERSION,
      storage: createJSONStorage(() => window.localStorage),
      partialize: ({ scenarios }) => ({ scenarios }),
      migrate: (persisted) => ({ scenarios: migrateScenarios(persisted) }),
      merge: (persisted, current) => ({ ...current, scenarios: migrateScenarios(persisted) }),
      onRehydrateStorage: () => () => useScenarioStore.setState({ hydrated: true }),
      skipHydration: true,
    },
  ),
);
