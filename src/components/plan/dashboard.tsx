"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { termLabel } from "@/engine/months";
import { EmptyState } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { AccuracyCards } from "./accuracy-cards";
import { BalanceChart } from "./balance-chart";
import { Hero } from "./hero";
import { TermDrawer } from "./term-drawer";
import { TermTimeline } from "./term-timeline";
import { usePlanView } from "./use-plan-result";

/** Dashboard order (docs/04): hero → chart → timeline → summary/ask (Phase 6) → improve-accuracy cards. */
export function Dashboard() {
  const view = usePlanView();
  const [open, setOpenState] = useState<string | null>(null);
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
        description="Answer five quick questions and your chart appears. It takes about a minute."
        action={
          <Button asChild>
            <Link href="/start">Build my plan</Link>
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

  const { plan, result, cards } = view;
  return (
    <div className="flex flex-col gap-8">
      <Hero facts={result.facts} />
      {!result.tax.supported ? (
        <p role="note" className="rounded-input border border-warning/50 bg-surface p-4 text-sm">
          {result.tax.unsupportedReason}
        </p>
      ) : null}
      <BalanceChart months={result.cashflow.months} facts={result.facts} termLabels={labels} />
      <TermTimeline terms={plan.terms} labels={labels} onOpen={setOpen} />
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
