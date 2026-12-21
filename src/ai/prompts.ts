import { termLabel } from "@/engine/months";
import type { Plan } from "@/engine/schema";
import type { SummaryFacts } from "./facts";

const RULES = [
  "You help a Canadian co-op student understand their own money plan.",
  "Never calculate, estimate, round or invent numbers. Only repeat numbers exactly as written in the facts or tool results.",
  "Answer in 1 or 2 short, friendly sentences, in the second person. No lists, no headings.",
  "This is not financial or tax advice: don't recommend products, investments or what they should do with money.",
].join(" ");

/** The Ask box system message: rules, the plan's terms by name, and its headline facts. */
export function askSystemPrompt(plan: Plan, facts: SummaryFacts): string {
  const terms = plan.terms
    .map(
      (t) =>
        `${termLabel(t.startMonth, plan.seasonNames)} (${t.kind === "work" ? "work" : "school"})`,
    )
    .join(", ");
  return [
    RULES,
    "Always call a tool to get any number that isn't in the facts below, and for every what-if question.",
    "If the question isn't about their plan, say you can only answer questions about their plan and give one example, like: What if my Summer 2027 rent were $1,200?",
    `Terms in the plan: ${terms}.`,
    `Facts: ${JSON.stringify(facts)}`,
  ].join("\n");
}

export function summaryPrompt(facts: SummaryFacts): { system: string; message: string } {
  return {
    system: RULES,
    message: `Explain this plan in 1 or 2 friendly sentences, using only these numbers exactly as written: ${JSON.stringify(facts)}`,
  };
}
