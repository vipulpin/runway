import { runPlan } from "@/engine/plan";
import type { Plan } from "@/engine/schema";
import type { ScenarioChange } from "@/engine/scenarios";
import { summarySentence } from "@/lib/plan-text";
import { summaryFacts } from "./facts";
import type { Llm } from "./llm";
import { checkNumbers } from "./number-checker";
import { askSystemPrompt, summaryPrompt } from "./prompts";
import { runTool, TOOL_DECLARATIONS, type ToolOutcome } from "./tools";

export interface AiAnswer {
  text: string;
  /** "ai" = written by the model and passed the number check; "template" = written by the app. */
  source: "ai" | "template";
  changes: string[];
  /** Apply with applyChange in the browser for "Save as scenario" (the server never sees names). */
  change?: ScenarioChange;
}

const MAX_TOOL_ROUNDS = 3;

/** F10: answer a question about the plan. The model picks tools; the engine does the math. */
export async function askPlan(plan: Plan, question: string, llm: Llm): Promise<AiAnswer> {
  const base = summaryFacts(runPlan(plan).facts);
  const session = llm.startChat(askSystemPrompt(plan, base), TOOL_DECLARATIONS);
  const outcomes: ToolOutcome[] = [];

  let turn = await session.send(question);
  for (let round = 0; round < MAX_TOOL_ROUNDS && turn.calls.length > 0; round++) {
    const responses = turn.calls.map((call) => {
      const outcome = runTool(plan, call.name, call.args);
      outcomes.push(outcome);
      return {
        id: call.id,
        name: call.name,
        response: outcome.ok ? outcome.facts : { error: outcome.error },
      };
    });
    turn = await session.send(responses);
  }

  const done = outcomes.filter((o): o is Extract<ToolOutcome, { ok: true }> => o.ok);
  const last = done[done.length - 1];
  const failed = outcomes.find((o): o is Extract<ToolOutcome, { ok: false }> => !o.ok);
  const text = turn.text.trim();
  // The student's own numbers may be repeated back, as may anything the engine returned.
  const allowed = { base, question, tools: outcomes.map((o) => (o.ok ? o.facts : o.error)) };

  if (text && checkNumbers(text, allowed).ok && turn.calls.length === 0) {
    return { text, source: "ai", changes: last?.changes ?? [], change: last?.change };
  }
  const fallback = last?.template ?? (failed ? failed.error : summarySentence(runPlan(plan).facts));
  return {
    text: fallback,
    source: "template",
    changes: last?.changes ?? [],
    change: last?.change,
  };
}

/** F11: a 1–2 sentence summary, checked against the facts, with the app's own sentence as fallback. */
export async function summarize(plan: Plan, llm: Llm): Promise<AiAnswer> {
  const engineFacts = runPlan(plan).facts;
  const facts = summaryFacts(engineFacts);
  const { system, message } = summaryPrompt(facts);
  const turn = await llm.startChat(system, []).send(message);
  const text = turn.text.trim();
  if (text && checkNumbers(text, facts).ok) return { text, source: "ai", changes: [] };
  return { text: summarySentence(engineFacts), source: "template", changes: [] };
}
