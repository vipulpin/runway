import type { ChatSession, Llm, LlmTurn, ToolResponse } from "@/ai/llm";

/** A scripted model: returns the given turns in order and records what it was sent. */
/** A turn can be a function of the message it answers (e.g. to quote a tool result). */
export type FakeTurn = LlmTurn | ((message: string | ToolResponse[]) => LlmTurn);

export function fakeLlm(turns: FakeTurn[]) {
  const sent: (string | ToolResponse[])[] = [];
  const systems: string[] = [];
  let i = 0;
  const llm: Llm = {
    startChat(system): ChatSession {
      systems.push(system);
      return {
        async send(message) {
          sent.push(message);
          const turn = turns[i++];
          if (!turn) throw new Error("fake LLM ran out of turns");
          return typeof turn === "function" ? turn(message) : turn;
        },
      };
    },
  };
  return { llm, sent, systems };
}

export const say = (text: string): LlmTurn => ({ text, calls: [] });
export const call = (name: string, args: unknown): LlmTurn => ({
  text: "",
  calls: [{ name, args }],
});
