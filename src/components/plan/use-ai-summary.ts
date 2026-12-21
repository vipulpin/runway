"use client";

import { useEffect, useState } from "react";
import type { PlanFacts } from "@/engine/facts";
import type { PlanInput } from "@/engine/schema";
import { fetchSummary } from "@/lib/ai-client";

/** Summaries by facts, for this page visit (docs/03: cache by a hash of the facts). */
const cache = new Map<string, string | null>();
let aiOff = false;

const DEBOUNCE_MS = 800;

/**
 * The AI's 1–2 sentence summary, or null while waiting, when AI is off, or when the reply was
 * replaced by the app's own sentence (the hero already shows that one).
 */
export function useAiSummary(plan: PlanInput, facts: PlanFacts, enabled: boolean): string | null {
  const key = JSON.stringify(facts);
  const [, setVersion] = useState(0);

  useEffect(() => {
    if (!enabled || aiOff || cache.has(key)) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchSummary(plan, controller.signal)
        .then((reply) => {
          if (reply.kind === "off") aiOff = true;
          // "busy" isn't cached, so a later change tries again.
          if (reply.kind === "ok") cache.set(key, reply.source === "ai" ? reply.text : null);
          setVersion((v) => v + 1);
        })
        .catch(() => {});
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, key, plan]);

  return enabled ? (cache.get(key) ?? null) : null;
}
