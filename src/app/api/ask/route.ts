import { z } from "zod";
import { askPlan } from "@/ai/ask";
import { json, readRequest } from "@/ai/route-helpers";

const askBody = z.object({ question: z.string().trim().min(3).max(300) });

/** POST { plan, question } → { status: "ok", text, source, changes, scenario? } or { status: "off" }. */
export async function POST(request: Request) {
  const req = await readRequest(request, askBody);
  if (!req.ok) return req.response;
  try {
    const answer = await askPlan(req.plan, req.body.question, req.llm);
    return json({ status: "ok", ...answer });
  } catch {
    return json({ error: "AI is busy, try again in a minute." }, 503);
  }
}
