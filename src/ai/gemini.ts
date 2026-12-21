import "server-only";
import { ApiError, type Content, GoogleGenAI, ThinkingLevel } from "@google/genai";
import { aiConfig, FALLBACK_MODELS } from "./config";
import type { ChatSession, Llm, LlmTurn, ToolResponse } from "./llm";
import type { ToolDeclaration } from "./tools";

/** Gemini, server side only: the key never reaches the browser. */
const TIMEOUT_MS = 25_000;

class GeminiTimeout extends Error {}

function withTimeout<T>(promise: Promise<T>): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new GeminiTimeout("Gemini timed out")), TIMEOUT_MS),
    ),
  ]);
}

/**
 * Errors worth trying the next model for: the model name is unknown (404), its free quota is used
 * up (429), Google is overloaded (500/503), or it took too long. A bad key (400/403) is not:
 * every model would fail the same way.
 */
function shouldTryNextModel(error: unknown): boolean {
  if (error instanceof GeminiTimeout) return true;
  if (error instanceof ApiError) return [404, 429, 500, 503].includes(error.status);
  return false;
}

/** What went wrong, for the server log only. No plan data or question text is logged. */
function describe(error: unknown): string {
  if (error instanceof ApiError) return `${error.status} ${error.message.slice(0, 200)}`;
  if (error instanceof Error) return error.message.slice(0, 200);
  return "unknown error";
}

export function geminiLlm(): Llm {
  const { apiKey, model: preferred } = aiConfig();
  const ai = new GoogleGenAI({ apiKey });
  const models = [preferred, ...FALLBACK_MODELS.filter((m) => m !== preferred)];
  return {
    startChat(system: string, tools: ToolDeclaration[]): ChatSession {
      const contents: Content[] = [];
      // Once a model has answered, the chat stays on it (tool turns carry its thought signatures).
      let chosen: string | null = null;

      const call = (model: string) =>
        withTimeout(
          ai.models.generateContent({
            model,
            contents,
            config: {
              systemInstruction: system,
              temperature: 0.2,
              maxOutputTokens: 800,
              // Short answers from given facts don't need long thinking, and it keeps replies fast.
              thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
              ...(tools.length > 0 ? { tools: [{ functionDeclarations: tools }] } : {}),
            },
          }),
        );

      return {
        async send(message: string | ToolResponse[]): Promise<LlmTurn> {
          contents.push(
            typeof message === "string"
              ? { role: "user", parts: [{ text: message }] }
              : {
                  role: "user",
                  parts: message.map((r) => ({
                    functionResponse: { id: r.id, name: r.name, response: r.response },
                  })),
                },
          );
          const candidates = chosen ? [chosen] : models;
          let lastError: unknown;
          for (const model of candidates) {
            try {
              const response = await call(model);
              chosen = model;
              const content = response.candidates?.[0]?.content;
              if (content) contents.push(content);
              return {
                text: response.text ?? "",
                calls: (response.functionCalls ?? []).map((c) => ({
                  id: c.id,
                  name: c.name ?? "",
                  args: c.args ?? {},
                })),
              };
            } catch (error) {
              lastError = error;
              console.error(`[ai] ${model}: ${describe(error)}`);
              if (!shouldTryNextModel(error)) break;
            }
          }
          throw lastError;
        },
      };
    },
  };
}
