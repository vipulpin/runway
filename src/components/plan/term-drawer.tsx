"use client";

import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { REFERENCE } from "@/data/reference";
import { estimateHourlyPay } from "@/engine/estimates";
import {
  type Plan,
  type PlanInput,
  PROVINCES,
  type Province,
  type StudyTerm,
  type Term,
  type WorkTerm,
} from "@/engine/schema";
import { applyChange } from "@/engine/scenarios";
import { PROVINCE_NAMES } from "@/data/provinces";
import { Button } from "@/components/ui/button";
import { EstimateBadge } from "@/components/ui/estimate-badge";
import { Field, inputClass } from "@/components/ui/field";
import { MoneyField } from "@/components/ui/money-field";
import { formatMoney } from "@/lib/money-input";
import { SelectField } from "@/components/ui/select-field";
import { usePlanStore } from "@/store/plan";

/** Role categories that have Job Bank wages, with their labels (data-pipeline/seeds). */
const ROLE_OPTIONS = Array.from(
  new Map(REFERENCE.wages.map((w) => [w.roleCategory, w.roleLabel ?? w.roleCategory])),
  ([value, label]) => ({ value, label }),
);

interface Props {
  plan: Plan;
  termId: string | null;
  label: string;
  onClose: () => void;
  /** The element that opened the drawer; focus goes back there on close (docs/05). */
  returnFocusTo: HTMLElement | null;
  /** The term last opened, whose timeline button is the fallback focus target. */
  returnTermId: string | null;
}

/**
 * The term editor (docs/01 F3): essentials first, everything else under "More details". Every
 * change saves straight away, so the chart behind the drawer moves as you type.
 */
export function TermDrawer({ plan, termId, label, onClose, returnFocusTo, returnTermId }: Props) {
  const updateTerm = usePlanStore((s) => s.updateTerm);
  const setPlan = usePlanStore((s) => s.setPlan);
  const term = plan.terms.find((t) => t.id === termId);

  const update = (change: (t: Term) => Term) => termId && updateTerm(termId, change);
  const setLength = (months: number) => {
    if (!term) return;
    try {
      setPlan(
        applyChange(plan, {
          type: "term-length",
          term: term.id,
          lengthMonths: months,
        }) as PlanInput,
      );
    } catch {
      // An impossible length simply isn't applied; the select only offers valid values.
    }
  };

  return (
    <Dialog.Root open={term !== undefined} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/30 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          onCloseAutoFocus={(e) => {
            // Return focus to what opened the drawer. An "Add it" card can disappear once the
            // estimate is replaced, so fall back to the term's own button in the timeline.
            e.preventDefault();
            const back = returnFocusTo?.isConnected
              ? returnFocusTo
              : document.querySelector<HTMLElement>(
                  `[data-term-button="${CSS.escape(returnTermId ?? "")}"]`,
                );
            back?.focus();
          }}
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col overflow-y-auto border-l border-border bg-surface p-6 shadow-card data-[state=open]:animate-in data-[state=open]:duration-200 data-[state=open]:slide-in-from-right-8"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-xl font-semibold">{label}</Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-muted">
                {term?.kind === "work" ? "Work term" : "School term"}. Changes save as you type.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label="Close">
                <X aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>
          <div className="mt-6 flex flex-col gap-5">
            {term?.kind === "work" ? (
              <WorkFields term={term} update={update} setLength={setLength} />
            ) : term?.kind === "study" ? (
              <StudyFields term={term} update={update} />
            ) : null}
          </div>
          <Dialog.Close asChild>
            <Button className="mt-8 self-start">Done</Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

type Update = (change: (t: Term) => Term) => void;

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step,
  hint,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
  step?: number;
  hint?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      {({ id, describedBy }) => (
        <input
          id={id}
          type="number"
          inputMode="decimal"
          className={inputClass + " font-mono tabular-nums"}
          value={value}
          min={min}
          max={max}
          step={step}
          aria-describedby={describedBy}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (e.target.value !== "" && Number.isFinite(n) && n >= min && n <= max) onChange(n);
          }}
        />
      )}
    </Field>
  );
}

function TextField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <Field label={label}>
      {({ id }) => (
        <input
          id={id}
          className={inputClass}
          value={value}
          maxLength={120}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Field>
  );
}

function Checkbox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
      <input
        type="checkbox"
        className="size-5 accent-[var(--color-brand)]"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}

function MoreDetails({ children }: { children: React.ReactNode }) {
  return (
    <details className="group rounded-input border border-border p-4">
      <summary className="cursor-pointer font-medium">More details</summary>
      <div className="mt-4 flex flex-col gap-5">{children}</div>
    </details>
  );
}

function WorkFields({
  term,
  update,
  setLength,
}: {
  term: WorkTerm;
  update: Update;
  setLength: (m: number) => void;
}) {
  const set = (patch: Partial<WorkTerm>) => update((t) => ({ ...t, ...patch }) as Term);
  const estimate =
    term.pay.source !== "offer" && term.roleCategory
      ? estimateHourlyPay(REFERENCE.wages, term.roleCategory, term.province, "low")
      : null;
  const median =
    term.pay.source !== "offer" && term.roleCategory
      ? estimateHourlyPay(REFERENCE.wages, term.roleCategory, term.province, "median")
      : null;
  const lengths = Array.from(new Set([4, 8, 12, 16, term.lengthMonths])).sort((a, b) => a - b);

  return (
    <>
      <MoneyField
        label={term.pay.type === "hourly" ? "Pay per hour" : "Salary per year"}
        value={term.pay.amount}
        onChange={(amount) => set({ pay: { ...term.pay, amount, source: "offer" } })}
        aside={estimate ? <EstimateBadge source={estimate.source} /> : null}
        hint={
          median && term.pay.source !== "offer"
            ? `Job Bank's median for this kind of role is ${formatMoney(median.amount, { showCents: true })} an hour. Type your offer to replace the estimate.`
            : undefined
        }
      />
      <NumberField
        label="Hours per week"
        value={term.pay.hoursPerWeek}
        min={1}
        max={80}
        step={0.5}
        onChange={(hoursPerWeek) => set({ pay: { ...term.pay, hoursPerWeek } })}
      />
      <TextField
        label="City"
        value={term.city ?? ""}
        onChange={(city) => set({ city: city || undefined })}
      />
      <SelectField
        label="Province you work in"
        value={term.province}
        onChange={(p) => set({ province: p as Province })}
        options={PROVINCES.map((p) => ({ value: p, label: PROVINCE_NAMES[p] }))}
      />
      <SelectField
        label="Term length"
        value={String(term.lengthMonths)}
        onChange={(v) => setLength(Number(v))}
        options={lengths.map((m) => ({ value: String(m), label: `${m} months` }))}
        hint="Later terms move to make room."
      />
      <MoneyField
        label="Rent while working"
        value={term.monthlyRent}
        onChange={(monthlyRent) => set({ monthlyRent })}
        suffix="/ month"
      />
      <MoreDetails>
        <SelectField
          label="Pay type"
          value={term.pay.type}
          onChange={(type) => set({ pay: { ...term.pay, type: type as "hourly" | "salary" } })}
          options={[
            { value: "hourly", label: "Hourly" },
            { value: "salary", label: "Salary" },
          ]}
        />
        <SelectField
          label="Paid every"
          value={term.pay.frequency}
          onChange={(frequency) =>
            set({ pay: { ...term.pay, frequency: frequency as WorkTerm["pay"]["frequency"] } })
          }
          options={[
            { value: "weekly", label: "Week" },
            { value: "biweekly", label: "Two weeks" },
            { value: "semimonthly", label: "Twice a month" },
            { value: "monthly", label: "Month" },
          ]}
        />
        {ROLE_OPTIONS.length > 0 ? (
          <SelectField
            label="Kind of role"
            value={term.roleCategory ?? ""}
            onChange={(roleCategory) => set({ roleCategory })}
            options={[{ value: "", label: "Not sure" }, ...ROLE_OPTIONS]}
            hint="Used for the pay estimate until you type your offer."
          />
        ) : null}
        <TextField
          label="Role title"
          value={term.roleTitle ?? ""}
          onChange={(roleTitle) => set({ roleTitle: roleTitle || undefined })}
        />
        <TextField
          label="Company"
          value={term.company ?? ""}
          onChange={(company) => set({ company: company || undefined })}
        />
        <MoneyField
          label="Signing bonus"
          value={term.signingBonus}
          onChange={(signingBonus) => set({ signingBonus })}
        />
        <MoneyField
          label="Relocation money"
          value={term.relocation}
          onChange={(relocation) => set({ relocation })}
        />
        <MoneyField
          label="Housing stipend"
          value={term.housingStipendMonthly}
          onChange={(housingStipendMonthly) => set({ housingStipendMonthly })}
          suffix="/ month"
        />
        <Checkbox
          label="Vacation pay is included in my pay"
          checked={term.vacationPayIncluded}
          onChange={(vacationPayIncluded) => set({ vacationPayIncluded })}
        />
        <Checkbox
          label="I'm keeping my lease in my school city"
          checked={term.keepStudyLease}
          onChange={(keepStudyLease) => set({ keepStudyLease })}
        />
        <MoneyField
          label="Moving cost"
          value={term.movingCost}
          onChange={(movingCost) => set({ movingCost })}
        />
        <SelectField
          label="Status"
          value={term.status}
          onChange={(status) => set({ status: status as WorkTerm["status"] })}
          options={[
            { value: "searching", label: "Still searching" },
            { value: "offer", label: "Offer received" },
            { value: "accepted", label: "Accepted" },
            { value: "completed", label: "Completed" },
          ]}
        />
      </MoreDetails>
    </>
  );
}

function StudyFields({ term, update }: { term: StudyTerm; update: Update }) {
  const set = (patch: Partial<StudyTerm>) => update((t) => ({ ...t, ...patch }) as Term);
  return (
    <>
      <MoneyField
        label="Tuition and fees"
        value={term.tuition}
        onChange={(tuition) => set({ tuition, tuitionSource: "typed" })}
        aside={
          term.tuitionSource === "statcan" ? (
            <EstimateBadge source="Statistics Canada average undergraduate tuition for your province and field, ÷ 2 terms" />
          ) : null
        }
        hint="For this term only."
      />
      <MoneyField
        label="Rent"
        value={term.monthlyRent}
        onChange={(monthlyRent) => set({ monthlyRent })}
        suffix="/ month"
      />
      <MoreDetails>
        <MoneyField
          label="Living costs"
          value={term.monthlyLiving ?? 80_000}
          onChange={(monthlyLiving) => set({ monthlyLiving })}
          suffix="/ month"
          hint="Food, phone, transit and personal spending."
        />
        <MoneyField
          label="Part-time job"
          value={term.partTimeIncomeMonthly}
          onChange={(partTimeIncomeMonthly) => set({ partTimeIncomeMonthly })}
          suffix="/ month"
          hint="After tax."
        />
        <MoneyField
          label="Scholarships and bursaries"
          value={term.scholarships}
          onChange={(scholarships) => set({ scholarships })}
        />
        <MoneyField
          label="Student aid"
          value={term.studentAid}
          onChange={(studentAid) => set({ studentAid })}
        />
        <SelectField
          label="When tuition is due"
          value={term.tuitionTiming}
          onChange={(tuitionTiming) =>
            set({ tuitionTiming: tuitionTiming as StudyTerm["tuitionTiming"] })
          }
          options={[
            { value: "first-month", label: "All at the start of term" },
            { value: "spread", label: "Spread across the term" },
          ]}
        />
      </MoreDetails>
    </>
  );
}
