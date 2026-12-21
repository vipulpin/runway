import { redactForAi } from "@/ai/redact";
import type { ScenarioChange } from "@/engine/scenarios";
import type { PlanInput } from "@/engine/schema";

/** Browser side of /api/summary and /api/ask. Never throws: every failure becomes "busy". */
export const BUSY = "AI is busy, try again in a minute.";

export type AiReply =
  | {
      kind: "ok";
      text: string;
      source: "ai" | "template";
      changes: string[];
      change?: ScenarioChange;
    }
  | { kind: "off" }
  | { kind: "busy"; message: string };

async function post(path: string, body: object, signal?: AbortSignal): Promise<AiReply> {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
    const data = (await res.json()) as Record<string, unknown>;
    if (data.status === "off") return { kind: "off" };
    if (res.ok && data.status === "ok" && typeof data.text === "string") {
      return {
        kind: "ok",
        text: data.text,
        source: data.source === "ai" ? "ai" : "template",
        changes: Array.isArray(data.changes) ? data.changes.map(String) : [],
        change: data.change as ScenarioChange | undefined,
      };
    }
    return { kind: "busy", message: typeof data.error === "string" ? data.error : BUSY };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    return { kind: "busy", message: BUSY };
  }
}

export function fetchSummary(plan: PlanInput, signal?: AbortSignal) {
  return post("/api/summary", { plan: redactForAi(plan) }, signal);
}

export function fetchAnswer(plan: PlanInput, question: string, signal?: AbortSignal) {
  return post("/api/ask", { plan: redactForAi(plan), question }, signal);
}
