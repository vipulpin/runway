"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertDialog } from "radix-ui";
import { runPlan } from "@/engine/plan";
import { parsePlan, type PlanInput } from "@/engine/schema";
import { EmptyState } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money-input";
import { longMonth } from "@/lib/plan-text";
import { usePlanStore } from "@/store/plan";
import { useScenarioStore } from "@/store/scenarios";

interface Row {
  id: string;
  name: string;
  savedAt?: string;
  plan?: PlanInput;
  lowest: string;
  lowestMonth: string;
  ending: string;
  monthsBelowZero: number;
}

function summarise(id: string, name: string, plan: PlanInput, savedAt?: string): Row | null {
  try {
    const f = runPlan(parsePlan(plan)).facts;
    return {
      id,
      name,
      savedAt,
      plan,
      lowest: formatMoney(f.lowestBalance),
      lowestMonth: longMonth(f.lowestBalanceMonth),
      ending: formatMoney(f.endingBalance),
      monthsBelowZero: f.monthsBelowZero,
    };
  } catch {
    return null;
  }
}

/** Saved what-ifs next to the current plan. The engine reruns each one; nothing is stored but the plan. */
export function ScenarioList() {
  const scenariosReady = useScenarioStore((s) => s.hydrated);
  const planReady = usePlanStore((s) => s.hydrated);
  const hydrated = scenariosReady && planReady;
  const scenarios = useScenarioStore((s) => s.scenarios);
  const remove = useScenarioStore((s) => s.remove);
  const current = usePlanStore((s) => s.plan);
  const setPlan = usePlanStore((s) => s.setPlan);
  const [message, setMessage] = useState<string | null>(null);

  const rows = useMemo(() => {
    const base = current ? summarise("current", "Your plan now", current) : null;
    const saved = scenarios.flatMap((s) => summarise(s.id, s.name, s.plan, s.savedAt) ?? []);
    return { base, saved };
  }, [current, scenarios]);

  if (!hydrated) return <p aria-busy="true">Loading your scenarios…</p>;
  if (rows.saved.length === 0) {
    return (
      <EmptyState
        title="No scenarios yet"
        description="Ask your plan a what-if on the Plan page, then choose Save as scenario. It will be listed here."
        action={
          <Button asChild>
            <Link href={current ? "/plan" : "/start"}>
              {current ? "Go to my plan" : "Build my plan — 1 minute"}
            </Link>
          </Button>
        }
      />
    );
  }

  const all = rows.base ? [rows.base, ...rows.saved] : rows.saved;
  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-x-auto rounded-card border border-border bg-surface shadow-card">
        <table className="w-full min-w-[36rem] text-left">
          <caption className="sr-only">Your plan and saved scenarios, side by side</caption>
          <thead className="border-b border-border text-sm text-muted">
            <tr>
              <th scope="col" className="p-4 font-medium">
                Scenario
              </th>
              <th scope="col" className="p-4 font-medium">
                Lowest point
              </th>
              <th scope="col" className="p-4 font-medium">
                Months below $0
              </th>
              <th scope="col" className="p-4 font-medium">
                Ending balance
              </th>
              <th scope="col" className="p-4 font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {all.map((r) => (
              <tr key={r.id} className="border-b border-border last:border-0">
                <th scope="row" className="p-4 font-medium">
                  {r.name}
                </th>
                <td className="p-4 tabular-nums">
                  {r.lowest} <span className="text-sm text-muted">in {r.lowestMonth}</span>
                </td>
                <td className="p-4 tabular-nums">{r.monthsBelowZero}</td>
                <td className="p-4 tabular-nums">{r.ending}</td>
                <td className="p-4">
                  {r.plan && r.id !== "current" ? (
                    <div className="flex flex-wrap justify-end gap-2">
                      <UseScenario
                        name={r.name}
                        onConfirm={() => {
                          setPlan(r.plan!);
                          setMessage(`"${r.name}" is now your plan.`);
                        }}
                      />
                      <Button
                        variant="secondary"
                        aria-label={`Delete ${r.name}`}
                        onClick={() => {
                          remove(r.id);
                          setMessage(`Deleted "${r.name}".`);
                        }}
                      >
                        Delete
                      </Button>
                    </div>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p role="status" className="min-h-6 text-sm">
        {message}
      </p>
      <p className="text-sm text-muted">
        Scenarios are saved in this browser only. Tax, refunds and pay are estimates.
      </p>
    </div>
  );
}

function UseScenario({ name, onConfirm }: { name: string; onConfirm: () => void }) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild>
        <Button variant="secondary" aria-label={`Use as my plan: ${name}`}>
          Use as my plan
        </Button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-40 bg-ink/30" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-card border border-border bg-surface p-6 shadow-card">
          <AlertDialog.Title className="text-lg font-semibold">
            Use this scenario?
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-muted">
            &ldquo;{name}&rdquo; replaces your current plan. Save your current plan as a scenario or
            export it first if you want to keep it.
          </AlertDialog.Description>
          <div className="mt-6 flex justify-end gap-3">
            <AlertDialog.Cancel asChild>
              <Button variant="secondary">Keep my plan</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button onClick={onConfirm}>Use it</Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
