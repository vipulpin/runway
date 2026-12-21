import { describe, expect, it } from "vitest";
import { askPlan, summarize } from "@/ai/ask";
import type { ToolResponse } from "@/ai/llm";
import { runPlan } from "@/engine/plan";
import { parsePlan } from "@/engine/schema";
import { formatMoney } from "@/lib/money-input";
import { summarySentence } from "@/lib/plan-text";
import { basePlan } from "../engine/fixtures";
import { call, fakeLlm, say } from "./fake-llm";

const plan = parsePlan(basePlan());
const facts = runPlan(plan).facts;

describe("summarize", () => {
  it("keeps an AI sentence whose numbers all come from the facts", async () => {
    const text = `You end ${"December 2027"} with ${formatMoney(facts.endingBalance)}.`;
    const { llm } = fakeLlm([say(text)]);
    expect(await summarize(plan, llm)).toEqual({ text, source: "ai", changes: [] });
  });

  it("replaces an AI sentence with a made-up number", async () => {
    const { llm } = fakeLlm([say("You'll have about $1,234,567 left.")]);
    expect(await summarize(plan, llm)).toEqual({
      text: summarySentence(facts),
      source: "template",
      changes: [],
    });
  });

  it("falls back on an empty reply", async () => {
    const { llm } = fakeLlm([say("  ")]);
    expect((await summarize(plan, llm)).source).toBe("template");
  });

  it("sends no names, notes or school to the model", async () => {
    const named = parsePlan(basePlan({ name: "Priya's plan" } as never));
    const { llm, sent, systems } = fakeLlm([say("ok")]);
    await summarize(named, llm);
    expect(JSON.stringify([sent, systems])).not.toContain("Priya");
  });
});

describe("askPlan", () => {
  it("runs the tool the model asks for and keeps a checked answer", async () => {
    const { llm } = fakeLlm([
      call("run_rent_scenario", { term: "Summer 2027", monthlyRent: 1500 }),
      // The model quotes the tool result it was given.
      (message) => {
        const after = (message as ToolResponse[])[0]?.response.after as Record<string, string>;
        return say(
          `Your lowest point would be ${after.lowestBalance} in ${after.lowestBalanceMonth}.`,
        );
      },
    ]);
    const out = await askPlan(plan, "What if my Summer 2027 rent were $1,500?", llm);
    expect(out.source).toBe("ai");
    expect(out.text).toMatch(/^Your lowest point would be -?\$[\d,]+ in \w+ \d{4}\.$/);
    expect(out.changes).toEqual(["Summer 2027", "$1,500 rent"]);
    expect(out.change).toEqual({ type: "rent", term: "w1", monthlyRent: 150_000 });
  });

  it("uses the tool's template when the model invents a number", async () => {
    const { llm } = fakeLlm([
      call("run_rent_scenario", { term: "Summer 2027", monthlyRent: 1500 }),
      say("You'd save roughly $9,876 overall."),
    ]);
    const out = await askPlan(plan, "What if my Summer 2027 rent were $1,500?", llm);
    expect(out.source).toBe("template");
    expect(out.text).toMatch(
      /^With rent of \$1,500 a month in Summer 2027, your lowest point would be/,
    );
    expect(out.change).toMatchObject({ type: "rent" });
  });

  it("may repeat numbers from the question itself", async () => {
    const { llm } = fakeLlm([
      say("I can only answer questions about your plan, like rent of $1,500 in Summer 2027."),
    ]);
    const out = await askPlan(plan, "What is 1500 times 2027?", llm);
    expect(out.source).toBe("ai");
  });

  it("passes tool errors back to the model and falls back to the error", async () => {
    const { llm, sent } = fakeLlm([call("explain_term", { term: "Summer 2031" }), say("")]);
    const out = await askPlan(plan, "Explain Summer 2031", llm);
    expect(sent[1]).toEqual([
      expect.objectContaining({
        name: "explain_term",
        response: { error: expect.stringMatching(/No term called/) },
      }),
    ]);
    expect(out).toMatchObject({
      source: "template",
      text: expect.stringMatching(/No term called/),
    });
  });

  it("stops after three tool rounds", async () => {
    const loop = call("explain_term", { term: "Winter 2027" });
    const { llm, sent } = fakeLlm([loop, loop, loop, loop, say("never reached")]);
    const out = await askPlan(plan, "Explain Winter 2027", llm);
    expect(sent).toHaveLength(4); // question + 3 tool replies
    expect(out.source).toBe("template");
    expect(out.text).toMatch(/^In Winter 2027, your balance goes from/);
  });

  it("lists the plan's terms in the system prompt", async () => {
    const { llm, systems } = fakeLlm([say("Sure.")]);
    await askPlan(plan, "hi", llm);
    expect(systems[0]).toContain("Winter 2027 (school), Summer 2027 (work), Fall 2027 (school)");
    expect(systems[0]).toMatch(/Never calculate/);
  });
});
