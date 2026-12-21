import { migratePlanState, type SavedPlanState } from "@/store/plan-schema";

/**
 * The export file: the user's own backup, and how they move a plan to another browser.
 * Plain JSON so it's readable; validated in full on import, so a bad file can't break the app.
 */
export const FILE_KIND = "runway-plan";
export const FILE_VERSION = 1;

export function planFileName(today: Date): string {
  const iso = today.toISOString().slice(0, 10);
  return `runway-plan-${iso}.json`;
}

export function exportPlanFile(state: SavedPlanState, today: Date): string {
  return `${JSON.stringify(
    {
      kind: FILE_KIND,
      version: FILE_VERSION,
      exportedOn: today.toISOString().slice(0, 10),
      ...state,
    },
    null,
    2,
  )}\n`;
}

export type ImportResult = { ok: true; state: SavedPlanState } | { ok: false; error: string };

const MAX_FILE_BYTES = 1_000_000;

export function importPlanFile(text: string): ImportResult {
  if (text.length > MAX_FILE_BYTES)
    return { ok: false, error: "That file is too big to be a Runway plan." };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "That file isn't a Runway plan (it isn't valid JSON)." };
  }
  if (!data || typeof data !== "object" || (data as { kind?: unknown }).kind !== FILE_KIND) {
    return {
      ok: false,
      error: "That file isn't a Runway plan. Export one from the Profile page first.",
    };
  }
  if ((data as { version?: unknown }).version !== FILE_VERSION) {
    return {
      ok: false,
      error: "That plan was saved by a different version of Runway and can't be read.",
    };
  }
  const state = migratePlanState(data);
  if (!state.plan) {
    return { ok: false, error: "That plan file is damaged or incomplete, so nothing was changed." };
  }
  return { ok: true, state };
}
