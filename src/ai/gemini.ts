import "server-only";
import { type Content, GoogleGenAI } from "@google/genai";
import { aiConfig } from "./config";
import type { ChatSession, Llm, LlmTurn, ToolResponse } from "./llm";
import type { ToolDeclaration } from "./tools";

/** Gemini, server side only: the key never reaches the browser. */
const TIMEOUT_MS = 15_000;

function withTimeout<T>(promise: Promise<T>): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("Gemini timed out")), TIMEOUT_MS),
    ),
  ]);
}

export function geminiLlm(): Llm {
  const { apiKey, model } = aiConfig();
  const ai = new GoogleGenAI({ apiKey });
  return {
    startChat(system: string, tools: ToolDeclaration[]): ChatSession {
      const contents: Content[] = [];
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
          const response = await withTimeout(
            ai.models.generateContent({
              model,
              contents,
              config: {
                systemInstruction: system,
                temperature: 0.2,
                maxOutputTokens: 400,
                ...(tools.length > 0 ? { tools: [{ functionDeclarations: tools }] } : {}),
              },
            }),
          );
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
        },
      };
    },
  };
}
