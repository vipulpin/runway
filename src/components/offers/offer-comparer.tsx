"use client";

import { Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { compareOffers, type OfferInput, type OfferResult } from "@/engine/offers";
import { termLabel } from "@/engine/months";
import { type Plan, PROVINCES, type Province, type WorkTerm } from "@/engine/schema";
import { EmptyState } from "@/components/page-shell";
import { usePlanView } from "@/components/plan/use-plan-result";
import { Button } from "@/components/ui/button";
import { NumberField, TextField } from "@/components/ui/inputs";
import { MoneyField } from "@/components/ui/money-field";
import { SelectField } from "@/components/ui/select-field";
import { PROVINCE_NAMES } from "@/data/provinces";
import { formatMoney } from "@/lib/money-input";
import { useScenarioStore } from "@/store/scenarios";

interface OfferDraft {
  key: number;
  label: string;
  payType: "hourly" | "salary";
  amount: number;
  hoursPerWeek: number;
  city: string;
  province: Province;
  monthlyRent: number;
  signingBonus: number;
  relocation: number;
  lengthMonths: number;
}

const MAX_OFFERS = 3;

function fromTerm(term: WorkTerm, key: number, label: string): OfferDraft {
  return {
    key,
    label,
    payType: term.pay.type,
    amount: term.pay.amount,
    hoursPerWeek: term.pay.hoursPerWeek,
    city: term.city ?? "",
    province: term.province,
    monthlyRent: term.monthlyRent,
    signingBonus: term.signingBonus,
    relocation: term.relocation,
    lengthMonths: term.lengthMonths,
  };
}

function toInput(d: OfferDraft): OfferInput {
  return {
    label: d.label.trim() || `Offer ${d.key}`,
    pay: { type: d.payType, amount: d.amount, hoursPerWeek: d.hoursPerWeek },
    city: d.city.trim() || undefined,
    province: d.province,
    monthlyRent: d.monthlyRent,
    signingBonus: d.signingBonus,
    relocation: d.relocation,
    lengthMonths: d.lengthMonths,
  };
}

/** F6: two or three offers side by side, each run through the whole plan by the engine. */
export function OfferComparer() {
  const view = usePlanView();
  if (view.status === "loading") return <p aria-busy="true">Loading your plan…</p>;
  const works =
    view.status === "ready" ? view.plan.terms.filter((t): t is WorkTerm => t.kind === "work") : [];
  if (view.status !== "ready" || works.length === 0) {
    return (
      <EmptyState
        title="No work terms yet"
        description="Once your plan has a work term, add offers here to see how each one changes your take-home pay and your balance at graduation."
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
  return <Comparer plan={view.plan} works={works} />;
}

function Comparer({ plan, works }: { plan: Plan; works: WorkTerm[] }) {
  const [termId, setTermId] = useState(works[0]!.id);
  const term = works.find((w) => w.id === termId) ?? works[0]!;
  const [drafts, setDrafts] = useState<Record<string, OfferDraft[]>>({});
  const saved = drafts[term.id];
  const offers = useMemo(
    () => saved ?? [fromTerm(term, 1, "Offer 1"), fromTerm(term, 2, "Offer 2")],
    [saved, term],
  );
  const setOffers = (next: OfferDraft[]) => setDrafts((d) => ({ ...d, [term.id]: next }));
  const update = (key: number, patch: Partial<OfferDraft>) =>
    setOffers(offers.map((o) => (o.key === key ? { ...o, ...patch } : o)));

  const results = useMemo(() => {
    try {
      return { ok: true as const, rows: compareOffers(plan, term.id, offers.map(toInput)) };
    } catch (err) {
      return {
        ok: false as const,
        message: err instanceof Error ? err.message : "Check the offers.",
      };
    }
  }, [plan, term.id, offers]);

  const labelOf = (w: WorkTerm) => termLabel(w.startMonth, plan.seasonNames);

  return (
    <div className="flex flex-col gap-6">
      <SelectField
        label="Work term"
        value={term.id}
        onChange={setTermId}
        options={works.map((w) => ({ value: w.id, label: labelOf(w) }))}
        className="max-w-xs"
      />
      <div className="grid gap-4 lg:grid-cols-3">
        {offers.map((o, i) => (
          <fieldset
            key={o.key}
            className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5 shadow-card"
          >
            <legend className="sr-only">{o.label || `Offer ${i + 1}`}</legend>
            <TextField
              label="Name"
              value={o.label}
              onChange={(label) => update(o.key, { label })}
            />
            <SelectField
              label="Pay type"
              value={o.payType}
              onChange={(v) => update(o.key, { payType: v as OfferDraft["payType"] })}
              options={[
                { value: "hourly", label: "Hourly" },
                { value: "salary", label: "Salary" },
              ]}
            />
            <MoneyField
              label={o.payType === "hourly" ? "Pay per hour" : "Salary per year"}
              value={o.amount}
              onChange={(amount) => update(o.key, { amount })}
            />
            <NumberField
              label="Hours per week"
              value={o.hoursPerWeek}
              min={1}
              max={80}
              step={0.5}
              onChange={(hoursPerWeek) => update(o.key, { hoursPerWeek })}
            />
            <TextField label="City" value={o.city} onChange={(city) => update(o.key, { city })} />
            <SelectField
              label="Province"
              value={o.province}
              onChange={(p) => update(o.key, { province: p as Province })}
              options={PROVINCES.map((p) => ({ value: p, label: PROVINCE_NAMES[p] }))}
            />
            <MoneyField
              label="Rent"
              value={o.monthlyRent}
              onChange={(monthlyRent) => update(o.key, { monthlyRent })}
              suffix="/ month"
            />
            <MoneyField
              label="Signing bonus"
              value={o.signingBonus}
              onChange={(signingBonus) => update(o.key, { signingBonus })}
            />
            <MoneyField
              label="Relocation"
              value={o.relocation}
              onChange={(relocation) => update(o.key, { relocation })}
            />
            <SelectField
              label="Length"
              value={String(o.lengthMonths)}
              onChange={(v) => update(o.key, { lengthMonths: Number(v) })}
              options={Array.from(new Set([4, 8, 12, 16, o.lengthMonths]))
                .sort((a, b) => a - b)
                .map((m) => ({ value: String(m), label: `${m} months` }))}
            />
            {offers.length > 2 ? (
              <Button
                variant="secondary"
                onClick={() => setOffers(offers.filter((x) => x.key !== o.key))}
                aria-label={`Remove ${o.label || `offer ${i + 1}`}`}
              >
                <Trash2 aria-hidden="true" /> Remove
              </Button>
            ) : null}
          </fieldset>
        ))}
      </div>
      {offers.length < MAX_OFFERS ? (
        <div>
          <Button
            variant="secondary"
            onClick={() => {
              const key = Math.max(...offers.map((o) => o.key)) + 1;
              setOffers([...offers, fromTerm(term, key, `Offer ${key}`)]);
            }}
          >
            <Plus aria-hidden="true" /> Add an offer
          </Button>
        </div>
      ) : null}
      {results.ok ? (
        <Results rows={results.rows} termName={labelOf(term)} />
      ) : (
        <p role="alert" className="text-negative">
          {results.message}
        </p>
      )}
    </div>
  );
}

function Results({ rows, termName }: { rows: OfferResult[]; termName: string }) {
  const save = useScenarioStore((s) => s.save);
  const [saved, setSaved] = useState<string | null>(null);
  const best = Math.max(...rows.map((r) => r.endingBalance));
  // Only call one out when it's strictly higher than the rest.
  const unique = rows.filter((r) => r.endingBalance === best).length === 1;
  const metrics: { label: string; value: (r: OfferResult) => string }[] = [
    { label: `Pay before deductions (${termName})`, value: (r) => formatMoney(r.gross) },
    { label: "Tax, CPP and EI taken off", value: (r) => formatMoney(r.deductions) },
    { label: "Take-home pay", value: (r) => formatMoney(r.takeHome) },
    { label: "Rent, living and moving costs", value: (r) => formatMoney(r.costs) },
    { label: "What the term adds to your balance", value: (r) => formatMoney(r.termNet) },
    { label: "Tax refunds over the plan", value: (r) => formatMoney(r.refunds) },
    { label: "Lowest balance in the plan", value: (r) => formatMoney(r.lowestBalance) },
    { label: "Balance at the end of the plan", value: (r) => formatMoney(r.endingBalance) },
  ];
  return (
    <section aria-labelledby="offer-results" className="flex flex-col gap-3">
      <h2 id="offer-results" className="text-xl font-semibold">
        Side by side
      </h2>
      <div className="overflow-x-auto rounded-card border border-border bg-surface shadow-card">
        <table className="w-full min-w-[32rem] text-left">
          <caption className="sr-only">Offers compared for {termName}</caption>
          <thead className="border-b border-border">
            <tr>
              <td className="p-4" />
              {rows.map((r) => (
                <th key={r.label} scope="col" className="p-4 font-semibold">
                  {r.label}
                  {r.endingBalance === best && unique ? (
                    <span className="mt-1 block text-sm font-medium text-positive">
                      Highest ending balance
                    </span>
                  ) : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {metrics.map((m) => (
              <tr key={m.label} className="border-b border-border last:border-0">
                <th scope="row" className="p-4 font-normal text-muted">
                  {m.label}
                </th>
                {rows.map((r) => (
                  <td key={r.label} className="p-4 font-medium tabular-nums">
                    {m.value(r)}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row" className="p-4 font-normal text-muted">
                <span className="sr-only">Save</span>
              </th>
              {rows.map((r) => (
                <td key={r.label} className="p-4">
                  <Button
                    variant="secondary"
                    aria-label={`Save as scenario: ${r.label}`}
                    onClick={() => {
                      save(`${r.label} (${termName})`, r.plan);
                      setSaved(r.label);
                    }}
                  >
                    Save as scenario
                  </Button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p role="status" className="min-h-6 text-sm">
        {saved ? (
          <>
            Saved {saved}.{" "}
            <Link href="/scenarios" className="underline underline-offset-2">
              See your scenarios
            </Link>
          </>
        ) : null}
      </p>
      <p className="text-sm text-muted">
        Tax, refunds and take-home pay are estimates, worked out the same way as your plan.
      </p>
    </section>
  );
}
