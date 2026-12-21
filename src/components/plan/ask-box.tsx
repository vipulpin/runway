"use client";

import { MessageCircleQuestion } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useId, useMemo, useState } from "react";
import { applyChange } from "@/engine/scenarios";
import { type Plan, type PlanInput } from "@/engine/schema";
import { Button } from "@/components/ui/button";
import { AiLabel } from "@/components/ui/ai-label";
import { inputClass } from "@/components/ui/field";
import { type AiReply, fetchAnswer } from "@/lib/ai-client";
import { cn } from "@/lib/utils";
import { useScenarioStore } from "@/store/scenarios";

const MAX_QUESTION = 300;

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; reply: AiReply; planKey: string; saved?: boolean };

function examples(plan: Plan, labels: Record<string, string>): string[] {
  const work = plan.terms.find((t) => t.kind === "work");
  const study = [...plan.terms].reverse().find((t) => t.kind === "study");
  const out: string[] = [];
  if (work) {
    const label = labels[work.id];
    out.push(`What if my ${label} rent were $1,200?`);
    out.push(`What if ${label} paid $28 an hour?`);
    if (work.lengthMonths === 4) out.push(`What if I extend ${label} to 8 months?`);
  }
  if (study) out.push(`What if I buy a $1,500 laptop in ${labels[study.id]}?`);
  return out.slice(0, 3);
}

/** F10 "Ask your plan" (docs/03). The engine answers; the AI only reads the question and words it. */
export function AskBox({
  plan,
  input,
  labels,
}: {
  plan: Plan;
  input: PlanInput;
  labels: Record<string, string>;
}) {
  const [question, setQuestion] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });
  const save = useScenarioStore((s) => s.save);
  const ids = { input: useId(), hint: useId(), privacy: useId() };
  const planKey = useMemo(() => JSON.stringify(input), [input]);
  const tries = useMemo(() => examples(plan, labels), [plan, labels]);

  async function ask(text: string) {
    const q = text.trim();
    if (q.length < 3 || state.status === "loading") return;
    setState({ status: "loading" });
    const reply = await fetchAnswer(input, q);
    setState({ status: "done", reply, planKey });
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void ask(question);
  }

  // An answer is about the plan it was asked about. Once the plan changes, it's hidden.
  const current = state.status === "done" && state.planKey === planKey ? state : null;
  const reply = current?.reply;
  if (reply?.kind === "off") return null;

  function saveScenario() {
    if (!current || reply?.kind !== "ok" || !reply.change) return;
    try {
      const scenario = applyChange(plan, reply.change);
      save(reply.changes.join(" · ") || "What-if", scenario);
      setState({ ...current, saved: true });
    } catch {
      setState({
        ...current,
        reply: { kind: "busy", message: "That scenario couldn't be saved. Try asking again." },
      });
    }
  }

  return (
    <section
      aria-labelledby="ask-heading"
      className="rounded-card border border-border bg-surface p-6 shadow-card"
    >
      <h2 id="ask-heading" className="flex items-center gap-2 text-xl font-semibold">
        <MessageCircleQuestion aria-hidden="true" className="size-5" />
        Ask your plan
      </h2>
      <form onSubmit={onSubmit} className="mt-3 flex flex-col gap-3">
        <label htmlFor={ids.input} className="font-medium">
          Your question
        </label>
        <p id={ids.hint} className="-mt-2 text-sm text-muted">
          Try a what-if. The app does all the math; AI only reads your question and writes the
          answer.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <textarea
            id={ids.input}
            aria-describedby={`${ids.hint} ${ids.privacy}`}
            className={cn(inputClass, "h-auto min-h-11 flex-1 resize-y py-2.5")}
            rows={1}
            maxLength={MAX_QUESTION}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void ask(question);
              }
            }}
          />
          <Button type="submit" disabled={state.status === "loading" || question.trim().length < 3}>
            {state.status === "loading" ? "Asking…" : "Ask"}
          </Button>
        </div>
      </form>
      {tries.length > 0 ? (
        <div className="mt-3">
          <p className="text-sm text-muted">Examples:</p>
          <ul className="mt-1 flex flex-wrap gap-2">
            {tries.map((t) => (
              <li key={t}>
                <button
                  type="button"
                  className="min-h-11 rounded-full border border-border-strong px-3 text-left text-sm hover:bg-bg"
                  onClick={() => {
                    setQuestion(t);
                    void ask(t);
                  }}
                >
                  {t}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div aria-live="polite" className="mt-4">
        {state.status === "loading" ? (
          <div aria-busy="true">
            <span className="sr-only">Working out the answer…</span>
            <div className="h-5 w-3/4 animate-pulse rounded bg-border/60 motion-reduce:animate-none" />
          </div>
        ) : null}
        {reply?.kind === "busy" ? <p className="text-warning">{reply.message}</p> : null}
        {reply?.kind === "ok" ? (
          <div className="flex flex-col gap-3 rounded-input bg-bg p-4">
            <p className="max-w-prose">{reply.text}</p>
            {reply.source === "ai" ? (
              <p>
                <AiLabel />
              </p>
            ) : null}
            {reply.changes.length > 0 && reply.change ? (
              <>
                <div>
                  <p className="text-sm text-muted">What I changed:</p>
                  <ul aria-label="What I changed" className="mt-1 flex flex-wrap gap-2">
                    {reply.changes.map((c) => (
                      <li
                        key={c}
                        className="rounded-full border border-border px-3 py-1 text-sm font-medium"
                      >
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="text-sm text-muted">
                  Your plan hasn&apos;t changed. Save this as a scenario to keep it.
                </p>
                <div>
                  {current?.saved ? (
                    <p className="text-sm">
                      Saved.{" "}
                      <Link href="/scenarios" className="underline underline-offset-2">
                        See your scenarios
                      </Link>
                    </p>
                  ) : (
                    <Button variant="secondary" onClick={saveScenario}>
                      Save as scenario
                    </Button>
                  )}
                </div>
              </>
            ) : null}
          </div>
        ) : null}
      </div>

      <p id={ids.privacy} className="mt-4 text-sm text-muted">
        Your question and your plan&apos;s numbers are sent to Google Gemini (never names or company
        names). On Gemini&apos;s free tier, Google may use them to improve its products, so
        don&apos;t type anything private.
      </p>
    </section>
  );
}
