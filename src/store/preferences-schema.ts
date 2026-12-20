import { z } from "zod";

/**
 * Saved UI preferences. Kept separate from the store so the schema and migration
 * can be unit-tested without a browser.
 *
 * `motion`: "system" follows the OS reduced-motion setting; "reduce" always reduces.
 * There is deliberately no "force full motion" option: we never override a user's OS request.
 */
export const PREFERENCES_VERSION = 1;

export const preferencesSchema = z.object({
  motion: z.enum(["system", "reduce"]),
});

export type Preferences = z.infer<typeof preferencesSchema>;

export const DEFAULT_PREFERENCES: Preferences = { motion: "system" };

/**
 * Turn whatever is in localStorage into valid preferences.
 * Unknown, old or corrupted data falls back to defaults field by field instead of crashing the app.
 * When the schema changes, bump PREFERENCES_VERSION and add a `fromVersion` parameter with a step per old version.
 */
export function migratePreferences(persisted: unknown): Preferences {
  const result = preferencesSchema.partial().safeParse(persisted);
  if (!result.success) {
    return { ...DEFAULT_PREFERENCES };
  }
  return { ...DEFAULT_PREFERENCES, ...stripUndefined(result.data) };
}

function stripUndefined<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as Partial<T>;
}
