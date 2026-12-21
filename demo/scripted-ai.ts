import type { Page } from "@playwright/test";
import { askPlan, summarize } from "@/ai/ask";
import type { Llm, LlmCall } from "@/ai/llm";
import { parsePlan } from "@/engine/schema";

/**
 * The demo never calls Gemini. A scripted model stands in for it: it picks the same tool a real
 * model would, and the app's own askPlan runs the engine and writes the answer from the engine's
 * numbers (the "template" answer the app shows whenever the model's wording can't be used).
 * So every number in the video comes from the engine, exactly as in the real app.
 */
function scriptedLlm(calls: LlmCall[]): Llm {
  return {
    startChat: () => {
      let turn = 0;
      return {
        send: async () => (turn++ === 0 ? { text: "", calls } : { text: "", calls: [] }),
      };
    },
  };
}

export async function useScriptedAi(page: Page, calls: LlmCall[]) {
  await page.route("**/api/summary", async (route) => {
    const { plan } = route.request().postDataJSON() as { plan: unknown };
    const answer = await summarize(parsePlan(plan), scriptedLlm([]));
    await route.fulfill({ json: { status: "ok", ...answer } });
  });
  await page.route("**/api/ask", async (route) => {
    const { plan, question } = route.request().postDataJSON() as {
      plan: unknown;
      question: string;
    };
    const answer = await askPlan(parsePlan(plan), question, scriptedLlm(calls));
    await new Promise((r) => setTimeout(r, 700)); // a model takes a moment; so does the demo
    await route.fulfill({ json: { status: "ok", ...answer } });
  });
}
