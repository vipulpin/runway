import { z } from "zod";
import { summarize } from "@/ai/ask";
import { json, readRequest } from "@/ai/route-helpers";

/** POST { plan } → { status: "ok", text, source } or { status: "off" }. */
export async function POST(request: Request) {
  const req = await readRequest(request, z.object({}));
  if (!req.ok) return req.response;
  try {
    const answer = await summarize(req.plan, req.llm);
    return json({ status: "ok", text: answer.text, source: answer.source });
  } catch {
    // The client shows its own sentence when the AI is unavailable.
    return json({ error: "AI is busy, try again in a minute." }, 503);
  }
}
