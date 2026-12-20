"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  DEFAULT_PREFERENCES,
  migratePreferences,
  PREFERENCES_VERSION,
  type Preferences,
} from "./preferences-schema";

interface PreferencesState extends Preferences {
  setMotion: (motion: Preferences["motion"]) => void;
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      ...DEFAULT_PREFERENCES,
      setMotion: (motion) => set({ motion }),
    }),
    {
      name: "runway:preferences",
      version: PREFERENCES_VERSION,
      // `window.localStorage` throws on the server, which zustand catches, so nothing is stored there.
      storage: createJSONStorage(() => window.localStorage),
      partialize: ({ motion }) => ({ motion }),
      migrate: (persisted) => migratePreferences(persisted),
      merge: (persisted, current) => ({
        ...current,
        ...migratePreferences(persisted),
      }),
      // Load saved preferences after the first render, so server and client HTML match.
      skipHydration: true,
    },
  ),
);
