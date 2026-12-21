import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as ask } from "@/app/api/ask/route";
import { POST as summary } from "@/app/api/summary/route";
import { parsePlan } from "@/engine/schema";
import { basePlan } from "../engine/fixtures";

const plan = parsePlan(basePlan());
const post = (body: unknown) =>
  new Request("http://localhost/api/ask", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers: { "x-forwarded-for": `10.0.0.${Math.floor(Math.random() * 250)}` },
  });

afterEach(() => vi.unstubAllEnvs());

describe("AI routes", () => {
  it("say AI is off when there's no key, without reading the plan", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    for (const route of [ask, summary]) {
      const res = await route(post({ plan, question: "What if rent were $1,000?" }));
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ status: "off" });
    }
  });

  it("say AI is off when AI_ENABLED=false, even with a key", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("AI_ENABLED", "false");
    expect(await (await summary(post({ plan }))).json()).toEqual({ status: "off" });
  });

  it("reject bad requests before calling the model", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("AI_ENABLED", "true");
    expect((await ask(post("{not json"))).status).toBe(400);
    expect((await ask(post({ plan: { terms: "nope" }, question: "hello there" }))).status).toBe(
      400,
    );
    expect((await ask(post({ plan, question: "" }))).status).toBe(400);
    expect((await ask(post({ plan, question: "x".repeat(301) }))).status).toBe(400);
    expect((await ask(post("x".repeat(200_001)))).status).toBe(413);
  });

  it("rate-limit one visitor to 10 requests a minute", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("AI_ENABLED", "true");
    const same = () =>
      new Request("http://localhost/api/ask", {
        method: "POST",
        body: "{bad",
        headers: { "x-forwarded-for": "203.0.113.9" },
      });
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) statuses.push((await ask(same())).status);
    expect(statuses.slice(0, 10).every((s) => s === 400)).toBe(true);
    const last = await ask(same());
    expect(last.status).toBe(429);
    expect(await last.json()).toEqual({ error: "AI is busy, try again in a minute." });
  });
});
