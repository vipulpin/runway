import "server-only";

/**
 * AI settings, read on the server only. GEMINI_MODEL is configurable because Google renames free
 * models often; check Google AI Studio for the current one.
 */
export const DEFAULT_MODEL = "gemini-3.8-flash";

/** Tried in order when the chosen model is unknown, out of free quota or overloaded. */
export const FALLBACK_MODELS = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"];

export function aiConfig() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const enabled = process.env.AI_ENABLED !== "false" && Boolean(apiKey);
  return { enabled, apiKey, model: process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL };
}
