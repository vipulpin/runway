"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { termLabel } from "@/engine/months";
import { EmptyState } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import type { PlanFacts } from "@/engine/facts";
import type { PlanInput } from "@/engine/schema";
import { usePlanStore } from "@/store/plan";
import { useUiStore } from "@/store/ui";
import { AccuracyCards } from "./accuracy-cards";
import { AidNotices } from "./aid-notices";
import { AskBox } from "./ask-box";
import { Hero } from "./hero";
import { TermDrawer } from "./term-drawer";
import { TermTimeline } from "./term-timeline";
import { useAiSummary } from "./use-ai-summary";
import { usePlanView } from "./use-plan-result";
import { StudentAidCard } from "./student-aid-card";
import { YearView } from "./year-view";
import { yearSummaries } from "@/engine/years";
import { workTermMonthly } from "@/engine/take-home";

function HeroWithSummary({
  input,
  facts,
  aiEnabled,
}: {
  input: PlanInput;
  facts: PlanFacts;
  aiEnabled: boolean;
}) {
  return <Hero facts={facts} aiSummary={useAiSummary(input, facts, aiEnabled)} />;
}

/** Dashboard order (docs/04): hero (with summary) → chart → timeline → ask → improve-accuracy cards. */
export function Dashboard({ aiEnabled = false }: { aiEnabled?: boolean }) {
  const view = usePlanView();
  const input = usePlanStore((s) => s.plan);
  // Kept in a store so the command palette can open a term from any page.
  const open = useUiStore((s) => s.openTermId);
  const setOpenState = useUiStore((s) => s.openTerm);
  // Leaving the dashboard closes the drawer, so it doesn't reopen on the next visit.
  useEffect(() => () => setOpenState(null), [setOpenState]);
  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const [lastTerm, setLastTerm] = useState<string | null>(null);
  const setOpen = (termId: string) => {
    setTrigger(document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setOpenState(termId);
    setLastTerm(termId);
  };
  const labels = useMemo(() => {
    if (view.status !== "ready") return {};
    return Object.fromEntries(
      view.plan.terms.map((t) => [t.id, termLabel(t.startMonth, view.plan.seasonNames)]),
    );
  }, [view]);

  if (view.status === "loading") {
    return (
      <div aria-busy="true" aria-live="polite" className="flex flex-col gap-6">
        <p className="sr-only">Loading your plan…</p>
        <div className="h-40 animate-pulse rounded-card bg-border/60 motion-reduce:animate-none" />
        <div className="h-80 animate-pulse rounded-card bg-border/60 motion-reduce:animate-none" />
      </div>
    );
  }
  if (view.status === "empty") {
    return (
      <EmptyState
        title="No plan yet"
        description="Five short steps: school, terms, where you live, costs and pay. Then your plan appears."
        action={
          <Button asChild>
            <Link href="/start">Set up my profile</Link>
          </Button>
        }
      />
    );
  }
  if (view.status === "error") {
    return (
      <EmptyState
        title="This plan needs a fix"
        description={`${view.message} Start a new plan, or open a term below to change it.`}
        action={
          <Button asChild>
            <Link href="/start">Start a new plan</Link>
          </Button>
        }
      />
    );
  }

  const { plan, result, cards, aid } = view;
  return (
    <div className="flex flex-col gap-8">
      <HeroWithSummary input={input ?? plan} facts={result.facts} aiEnabled={aiEnabled} />
      {!result.tax.supported ? (
        <p role="note" className="rounded-input border border-warning/50 bg-surface p-4 text-sm">
          {result.tax.unsupportedReason}
        </p>
      ) : null}
      <YearView years={yearSummaries(result.cashflow)} termLabels={labels} />
      <TermTimeline
        terms={plan.terms}
        labels={labels}
        onOpen={setOpen}
        monthly={workTermMonthly(plan, result.tax)}
      />
      <StudentAidCard plan={plan} input={input ?? plan} />
      <AidNotices notices={aid} />
      {aiEnabled ? <AskBox plan={plan} input={input ?? plan} labels={labels} /> : null}
      <AccuracyCards cards={cards} onOpen={setOpen} />
      <p className="text-sm text-muted">
        Tax, refunds and pay are estimates. This is a planning tool, not tax or financial advice.{" "}
        <Link href="/tax" className="underline underline-offset-2">
          How tax is estimated
        </Link>
      </p>
      <TermDrawer
        plan={plan}
        termId={open}
        label={open ? (labels[open] ?? "") : ""}
        onClose={() => setOpenState(null)}
        returnFocusTo={trigger}
        returnTermId={lastTerm}
      />
    </div>
  );
}
