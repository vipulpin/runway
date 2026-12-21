"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { termLabel } from "@/engine/months";
import { savingsSplit, type SplitKey } from "@/engine/savings";
import { FHSA } from "@/engine/rules/savings";
import type { Plan, WorkTerm } from "@/engine/schema";
import { EmptyState } from "@/components/page-shell";
import { usePlanView } from "@/components/plan/use-plan-result";
import { Button } from "@/components/ui/button";
import { Checkbox, NumberField } from "@/components/ui/inputs";
import { MoneyField } from "@/components/ui/money-field";
import { SelectField } from "@/components/ui/select-field";
import { formatMoney } from "@/lib/money-input";
import { longMonth } from "@/lib/plan-text";

const TITLES: Record<SplitKey, string> = {
  "next-terms": "Keep for the terms ahead",
  emergency: "Emergency fund",
  tfsa: "TFSA (Tax-Free Savings Account)",
  fhsa: "FHSA (First Home Savings Account)",
  rrsp: "RRSP (Registered Retirement Savings Plan)",
  left: "Still unplaced",
};

/** F8: one order for money left after a work term. Explained, not advice (docs/02). */
export function SavingsView() {
  const view = usePlanView();
  if (view.status === "loading") return <p aria-busy="true">Loading your plan…</p>;
  const works =
    view.status === "ready" ? view.plan.terms.filter((t): t is WorkTerm => t.kind === "work") : [];
  if (view.status !== "ready" || works.length === 0) {
    return (
      <EmptyState
        title="Nothing to split yet"
        description="When your plan has a work term, you'll see an order for the money left after it here."
        action={
          <Button asChild>
            <Link href={view.status === "ready" ? "/plan" : "/start"}>
              {view.status === "ready" ? "Go to my plan" : "Build my plan — 1 minute"}
            </Link>
          </Button>
        }
      />
    );
  }
  return <Split plan={view.plan} works={works} />;
}

function Split({ plan, works }: { plan: Plan; works: WorkTerm[] }) {
  const [termId, setTermId] = useState(works[0]!.id);
  const [emergencyMonths, setEmergencyMonths] = useState(3);
  const [emergencySaved, setEmergencySaved] = useState(0);
  const [knowsTfsa, setKnowsTfsa] = useState(false);
  const [tfsaRoom, setTfsaRoom] = useState(0);
  const [fhsa, setFhsa] = useState(false);
  const [rrspRoom, setRrspRoom] = useState(0);

  const split = useMemo(
    () =>
      savingsSplit(plan, termId, {
        emergencyMonths,
        emergencySaved,
        tfsaRoom: knowsTfsa ? tfsaRoom : undefined,
        fhsa,
        rrspRoom: rrspRoom > 0 ? rrspRoom : undefined,
      }),
    [plan, termId, emergencyMonths, emergencySaved, knowsTfsa, tfsaRoom, fhsa, rrspRoom],
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
      <form
        aria-label="Savings details"
        className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 shadow-card"
        onSubmit={(e) => e.preventDefault()}
      >
        <SelectField
          label="After which work term?"
          value={termId}
          onChange={setTermId}
          options={works.map((w) => ({
            value: w.id,
            label: termLabel(w.startMonth, plan.seasonNames),
          }))}
        />
        <NumberField
          label="Emergency fund, in months of costs"
          value={emergencyMonths}
          min={0}
          max={12}
          onChange={setEmergencyMonths}
        />
        <MoneyField
          label="Already saved for emergencies"
          value={emergencySaved}
          onChange={setEmergencySaved}
        />
        <Checkbox label="I know my TFSA room" checked={knowsTfsa} onChange={setKnowsTfsa} />
        {knowsTfsa ? (
          <MoneyField
            label="TFSA room"
            value={tfsaRoom}
            onChange={setTfsaRoom}
            hint="It's in CRA My Account."
          />
        ) : null}
        <MoneyField
          label="RRSP room"
          value={rrspRoom}
          onChange={setRrspRoom}
          hint="On your latest notice of assessment. Leave at $0 if you don't know."
        />
        <Checkbox label="I'm saving for a first home" checked={fhsa} onChange={setFhsa} />
      </form>

      <section aria-labelledby="split-heading" className="flex flex-col gap-4" aria-live="polite">
        <div className="rounded-card border border-border bg-surface p-5 shadow-card">
          <h2 id="split-heading" className="text-xl font-semibold">
            At the end of {split.termLabel}
          </h2>
          <p className="mt-2 text-muted">
            Your balance in {longMonth(split.month)} is {formatMoney(split.balance)}.{" "}
            {split.shortfallLater
              ? "Your plan goes below $0 later, so nothing can move without making that worse."
              : `${formatMoney(split.available)} could move without your balance going below $0 later.`}
          </p>
        </div>
        <ol className="flex flex-col gap-3">
          {split.steps
            .filter((s) => s.key !== "left" || s.amount > 0)
            .map((s, i) => (
              <li
                key={s.key}
                className="rounded-card border border-border bg-surface p-5 shadow-card"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-semibold">
                    <span className="text-muted">{i + 1}. </span>
                    {TITLES[s.key]}
                  </h3>
                  <p className="text-xl font-semibold tabular-nums">{formatMoney(s.amount)}</p>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {s.reason}
                  {s.cap !== undefined && s.key !== "next-terms" && s.cap > 0
                    ? ` Up to ${formatMoney(s.cap)}.`
                    : ""}
                </p>
                {s.assumed ? <p className="mt-1 text-sm">{s.assumed}</p> : null}
              </li>
            ))}
        </ol>
        <p className="text-sm text-muted">
          This explains one common order; it isn&apos;t financial advice. Limits are from the CRA
          for {split.limitsYear}
          {split.limitsBorrowed ? " (the latest published)" : ""}. FHSA room is{" "}
          {formatMoney(FHSA.annual)} a year, up to {formatMoney(FHSA.lifetime)} in total.
        </p>
      </section>
    </div>
  );
}
