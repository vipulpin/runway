"use client";

import { useReducedMotion } from "motion/react";
import { usePreferences } from "@/store/preferences";

/**
 * True when motion should be reduced: the OS asks for it, or the student chose "Reduce motion" in
 * Settings. Use this, not Motion's useReducedMotion, which only knows the OS setting.
 */
export function useReduceMotion(): boolean {
  const os = useReducedMotion();
  const pref = usePreferences((s) => s.motion);
  return Boolean(os) || pref === "reduce";
}
