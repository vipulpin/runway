import "server-only";
import { z } from "zod";
import { planSchema, type Plan, type PlanInput } from "@/engine/schema";
import { aiConfig } from "./config";
import { geminiLlm } from "./gemini";
import { redactForAi } from "./redact";
import type { Llm } from "./llm";
import { createRateLimiter } from "./rate-limit";

/** Shared by /api/ask and /api/summary. Plans are validated by the engine's own schema. */
const MAX_BODY_BYTES = 200_000;

// 10 requests a minute per visitor across both routes keeps us well inside the free quota.
const allow = createRateLimiter({ limit: 10, windowMs: 60_000 });

export const AI_OFF = { status: "off" as const };

export type RouteResult<T> =
  { ok: true; plan: Plan; body: T; llm: Llm } | { ok: false; response: Response };

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function readRequest<T extends z.ZodType>(
  request: Request,
  extra: T,
): Promise<RouteResult<z.infer<T>>> {
  const config = aiConfig();
  if (!config.enabled) return { ok: false, response: json(AI_OFF) };

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allow(ip)) {
    return { ok: false, response: json({ error: "AI is busy, try again in a minute." }, 429) };
  }

  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return { ok: false, response: json({ error: "That plan is too big to send." }, 413) };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, response: json({ error: "Couldn't read that request." }, 400) };
  }
  const body = raw && typeof raw === "object" ? (raw as { plan?: unknown }) : {};
  const plan =
    body.plan &&
    typeof body.plan === "object" &&
    Array.isArray((body.plan as { terms?: unknown }).terms)
      ? redactForAi(body.plan as PlanInput)
      : body.plan;
  const parsed = z
    .object({ plan: planSchema })
    .and(extra)
    .safeParse({ ...body, plan });
  if (!parsed.success) {
    return { ok: false, response: json({ error: "That plan doesn't look right." }, 400) };
  }
  const { plan: checked, ...rest } = parsed.data as { plan: Plan } & z.infer<T>;
  return { ok: true, plan: checked, body: rest as z.infer<T>, llm: geminiLlm() };
}

export { json };
