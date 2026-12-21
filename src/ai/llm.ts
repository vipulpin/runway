import type { ToolDeclaration } from "./tools";

/**
 * The smallest interface the app needs from a language model. The Gemini adapter (gemini.ts)
 * implements it on the server; tests use a scripted fake, so the ask and summary flows are tested
 * without network calls.
 */
export interface LlmCall {
  id?: string;
  name: string;
  args: unknown;
}

export interface LlmTurn {
  text: string;
  calls: LlmCall[];
}

export interface ToolResponse {
  id?: string;
  name: string;
  response: Record<string, unknown>;
}

export interface ChatSession {
  send(message: string | ToolResponse[]): Promise<LlmTurn>;
}

export interface Llm {
  startChat(system: string, tools: ToolDeclaration[]): ChatSession;
}
