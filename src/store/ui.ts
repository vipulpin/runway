"use client";

import { create } from "zustand";

/** Short-lived UI state shared across components (not saved). */
interface UiState {
  /** The term whose drawer is open on the dashboard. */
  openTermId: string | null;
  openTerm: (id: string | null) => void;
}

export const useUiStore = create<UiState>()((set) => ({
  openTermId: null,
  openTerm: (openTermId) => set({ openTermId }),
}));
