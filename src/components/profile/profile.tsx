"use client";

import { Download, Pencil, RotateCcw, Upload } from "lucide-react";
import Link from "next/link";
import { AlertDialog } from "radix-ui";
import { useRef, useState } from "react";
import { PROVINCE_NAMES } from "@/data/provinces";
import { findSchool } from "@/data/schools";
import { addMonths, yearOf } from "@/engine/months";
import { PROVINCES, type PlanInput, type Province } from "@/engine/schema";
import { EmptyState } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { MoneyField } from "@/components/ui/money-field";
import { formatMoney } from "@/lib/money-input";
import { SelectField } from "@/components/ui/select-field";
import { exportPlanFile, importPlanFile, planFileName } from "@/lib/plan-file";
import { usePlanStore } from "@/store/plan";
import { useScenarioStore } from "@/store/scenarios";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const SAME = "same";

function Card({
  id,
  title,
  lead,
  children,
}: {
  id: string;
  title: string;
  lead?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="rounded-card border border-border bg-surface p-6 shadow-card"
    >
      <h2 id={id} className="text-xl font-semibold">
        {title}
      </h2>
      {lead ? <p className="mt-1 max-w-prose text-sm text-muted">{lead}</p> : null}
      <div className="mt-5 grid gap-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}

/** Years the plan covers, for "province on December 31" (tax uses where you live then). */
function planYears(plan: PlanInput): number[] {
  const first = plan.terms[0];
  const last = plan.terms[plan.terms.length - 1];
  if (!first || !last) return [];
  const from = yearOf(first.startMonth);
  const to = yearOf(addMonths(last.startMonth, last.lengthMonths - 1));
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

function DataCard() {
  const { plan, profile, setPlan, reset } = usePlanStore();
  const clearScenarios = useScenarioStore((s) => s.clear);
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  return (
    <section
      aria-labelledby="data-heading"
      className="rounded-card border border-border bg-surface p-6 shadow-card"
    >
      <h2 id="data-heading" className="text-xl font-semibold">
        Your data
      </h2>
      <p className="mt-1 max-w-prose text-sm text-muted">
        Your plan lives only in this browser. Export it to keep a backup or move it to another
        device.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        {plan ? (
          <Button
            variant="secondary"
            onClick={() => {
              const today = new Date();
              const blob = new Blob([exportPlanFile({ plan, profile }, today)], {
                type: "application/json",
              });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = planFileName(today);
              a.click();
              URL.revokeObjectURL(url);
              setMessage({ tone: "ok", text: "Plan exported. Keep the file somewhere safe." });
            }}
          >
            <Download aria-hidden="true" /> Export plan
          </Button>
        ) : null}
        <Button variant="secondary" onClick={() => fileInput.current?.click()}>
          <Upload aria-hidden="true" /> Import a plan
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          tabIndex={-1}
          aria-label="Plan file to import"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            const result = importPlanFile(await file.text());
            if (result.ok && result.state.plan) {
              setPlan(result.state.plan, result.state.profile);
              setMessage({ tone: "ok", text: "Plan imported." });
            } else if (!result.ok) {
              setMessage({ tone: "error", text: result.error });
            }
          }}
        />
        {plan ? (
          <AlertDialog.Root>
            <AlertDialog.Trigger asChild>
              <Button variant="ghost" className="text-negative">
                <RotateCcw aria-hidden="true" /> Delete my plan
              </Button>
            </AlertDialog.Trigger>
            <AlertDialog.Portal>
              <AlertDialog.Overlay className="fixed inset-0 z-40 bg-ink/30" />
              <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-card border border-border bg-surface p-6 shadow-card">
                <AlertDialog.Title className="text-lg font-semibold">
                  Delete your plan?
                </AlertDialog.Title>
                <AlertDialog.Description className="mt-2 text-muted">
                  This removes your plan, profile and saved scenarios from this browser. Export
                  first if you might want your plan back.
                </AlertDialog.Description>
                <div className="mt-6 flex justify-end gap-3">
                  <AlertDialog.Cancel asChild>
                    <Button variant="secondary">Keep it</Button>
                  </AlertDialog.Cancel>
                  <AlertDialog.Action asChild>
                    <Button
                      className="bg-negative text-surface hover:bg-negative/90"
                      onClick={() => {
                        reset();
                        clearScenarios();
                        setMessage({
                          tone: "ok",
                          text: "Your plan was deleted from this browser.",
                        });
                      }}
                    >
                      Delete
                    </Button>
                  </AlertDialog.Action>
                </div>
              </AlertDialog.Content>
            </AlertDialog.Portal>
          </AlertDialog.Root>
        ) : null}
      </div>
      <p
        role="status"
        aria-live="polite"
        className={
          message?.tone === "error"
            ? "mt-3 text-sm font-medium text-negative"
            : "mt-3 text-sm text-muted"
        }
      >
        {message?.text}
      </p>
    </section>
  );
}

export function Profile() {
  const { hydrated, plan } = usePlanStore();
  if (!hydrated) return <p aria-busy="true">Loading your profile…</p>;
  // The data card stays in the same place in both layouts, so its status message survives
  // an import that switches the page from "no profile" to the full profile.
  return (
    <div className="grid gap-6">
      {plan ? (
        <ProfileCards plan={plan} />
      ) : (
        <EmptyState
          title="No profile yet"
          description="Your profile is your plan's setup: school, program, terms, costs and pay. Set it up in about a minute, or import a plan you exported before."
          action={
            <Button asChild>
              <Link href="/start">Set up my profile</Link>
            </Button>
          }
        />
      )}
      <DataCard />
    </div>
  );
}

function ProfileCards({ plan: current }: { plan: PlanInput }) {
  const { updatePlan } = usePlanStore();
  const set = (patch: Partial<PlanInput>) => updatePlan((p) => ({ ...p, ...patch }));
  const residence = current.residenceByYear ?? {};
  const carry = current.tuitionCarryForward ?? { federal: 0, provincial: 0 };

  return (
    <>
      <SetupSummary plan={current} />

      <Card
        id="province-heading"
        title="Province"
        lead="Tax depends on the province you live in on December 31. If you move for a work term but keep your home, it usually stays the same."
      >
        <SelectField
          label="Home province"
          value={current.homeProvince}
          onChange={(p) => set({ homeProvince: p as Province })}
          options={PROVINCES.map((p) => ({ value: p, label: PROVINCE_NAMES[p] }))}
        />
        {planYears(current).map((year) => (
          <SelectField
            key={year}
            label={`Province on December 31, ${year}`}
            value={residence[String(year)] ?? SAME}
            onChange={(p) => {
              const next = { ...residence };
              if (p === SAME) delete next[String(year)];
              else next[String(year)] = p as Province;
              set({ residenceByYear: next });
            }}
            options={[
              { value: SAME, label: `Same as home (${PROVINCE_NAMES[current.homeProvince]})` },
              ...PROVINCES.map((p) => ({ value: p, label: PROVINCE_NAMES[p] })),
            ]}
          />
        ))}
      </Card>

      <Card id="refund-heading" title="Tax refund">
        <SelectField
          label="Tax refund arrives in"
          value={String(current.refundMonth ?? 5)}
          onChange={(m) => set({ refundMonth: Number(m) })}
          options={MONTH_NAMES.map((name, i) => ({
            value: String(i + 1),
            label: `${name} of the next year`,
          }))}
          hint="Most people who file in March or April get their refund by May."
        />
      </Card>

      <Card
        id="carry-heading"
        title="Unused tuition from past years"
        lead="If an earlier tax return carried tuition forward, add it here. It's on your latest Notice of Assessment."
      >
        <MoneyField
          label="Federal amount"
          value={carry.federal ?? 0}
          onChange={(federal) => set({ tuitionCarryForward: { ...carry, federal } })}
        />
        <MoneyField
          label="Provincial amount"
          value={carry.provincial ?? 0}
          onChange={(provincial) => set({ tuitionCarryForward: { ...carry, provincial } })}
        />
      </Card>

      <section
        aria-labelledby="history-heading"
        className="rounded-card border border-border bg-surface p-6 shadow-card"
      >
        <h2 id="history-heading" className="text-xl font-semibold">
          Co-op history
        </h2>
        <p className="mt-1 max-w-prose text-sm text-muted">
          Past work terms are part of your plan. Open one on the{" "}
          <Link href="/plan" className="underline underline-offset-2">
            plan page
          </Link>
          , type your real pay, and set its status to Completed.
        </p>
      </section>
    </>
  );
}

const HOUSING_NAME = {
  residence: "Residence",
  "off-campus": "Off campus",
  home: "At home",
} as const;

/** What the setup flow saved, with a way back into it. */
function SetupSummary({ plan }: { plan: PlanInput }) {
  const { profile } = usePlanStore();
  const school = findSchool(profile.schoolId);
  const setup = profile.setup;
  const study = plan.terms.filter((t) => t.kind === "study").length;
  const work = plan.terms.length - study;
  const rows: [string, string][] = [
    ["School", school?.name ?? "Not listed"],
    ["Program", profile.program ?? "Not set"],
    ["Terms", `${study} school, ${work} work`],
  ];
  if (setup) {
    rows.push([
      "Where you live",
      setup.housingByYear.map((h, i) => `Year ${i + 1}: ${HOUSING_NAME[h]}`).join(" · "),
    ]);
    rows.push([
      "Co-op pay",
      setup.hourlyPay === null
        ? "Estimate from Job Bank"
        : `${formatMoney(setup.hourlyPay)} an hour`,
    ]);
  }
  rows.push(["Money at the start", formatMoney(plan.startingBalance)]);
  return (
    <section
      aria-labelledby="setup-heading"
      className="rounded-card border border-border bg-surface p-6 shadow-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 id="setup-heading" className="text-xl font-semibold">
          Your setup
        </h2>
        <Button asChild variant="secondary" size="sm">
          <Link href="/start">
            <Pencil aria-hidden="true" /> {setup ? "Edit your setup" : "Redo your setup"}
          </Link>
        </Button>
      </div>
      <dl className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {!setup ? (
        <p className="mt-4 text-sm text-muted">
          This plan was made before costs were added to the setup. Redo it to add residence, fees
          and books. Job details, bonuses and one-time items you added are kept.
        </p>
      ) : null}
    </section>
  );
}
