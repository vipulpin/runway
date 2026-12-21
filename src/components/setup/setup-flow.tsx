"use client";

import { ArrowLeft, ArrowRight, BedDouble, House, KeyRound } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useId, useMemo, useRef, useState } from "react";
import { matchProgramParts, PROGRAM_SUGGESTIONS } from "@/data/programs";
import { PROVINCE_NAMES } from "@/data/provinces";
import { REFERENCE } from "@/data/reference";
import { findSchool, SCHOOLS } from "@/data/schools";
import { estimateHourlyPay, estimateRent, estimateTuitionPerTerm } from "@/engine/estimates";
import {
  DEFAULT_HOURS_PER_WEEK,
  estimateStudyCosts,
  type FirstRunAnswers,
  type Housing,
  planFromFirstRun,
  rebuildPlan,
  schoolYearIndex,
  type StudyCosts,
  studyTermCost,
} from "@/engine/first-run";
import { formatMoney } from "@/lib/money-input";
import { termLabel, type YearMonth } from "@/engine/months";
import { runPlan } from "@/engine/plan";
import { OSAP_REPAYMENT } from "@/engine/rules/student-aid";
import { workTermMonthly } from "@/engine/take-home";
import { parsePlan, PROVINCES, type Province } from "@/engine/schema";
import { type TermKind, termsFromPattern } from "@/engine/sequence";
import { Button } from "@/components/ui/button";
import { EstimateBadge } from "@/components/ui/estimate-badge";
import { Field, inputClass } from "@/components/ui/field";
import { MoneyField } from "@/components/ui/money-field";
import { SelectField } from "@/components/ui/select-field";
import { cn } from "@/lib/utils";
import { usePlanStore } from "@/store/plan";
import type { Setup } from "@/store/plan-schema";
import { COMMON_PATTERNS } from "./patterns";
import { upcomingTermStarts } from "./start-terms";
import { TermLine } from "./term-line";

const NOT_LISTED = "not-listed";
const STEPS = [
  "School and program",
  "Your terms",
  "Where you live",
  "Your costs",
  "Pay, aid and money",
] as const;

const HOUSING: { value: Housing; label: string; detail: string; Icon: typeof House }[] = [
  {
    value: "residence",
    label: "Residence",
    detail: "Room and meal plan, billed each term",
    Icon: BedDouble,
  },
  {
    value: "off-campus",
    label: "Off campus",
    detail: "Rent plus groceries, every month",
    Icon: KeyRound,
  },
  { value: "home", label: "At home", detail: "No rent or groceries", Icon: House },
];

const COST_LINES: {
  key: keyof StudyCosts;
  label: string;
  per: "term" | "month";
  when?: Housing;
  hint?: string;
}[] = [
  { key: "tuitionPerTerm", label: "Tuition", per: "term" },
  {
    key: "feesPerTerm",
    label: "Compulsory fees",
    per: "term",
    hint: "Student union, health plan, athletics, transit pass. Charged with tuition.",
  },
  { key: "booksPerTerm", label: "Books and supplies", per: "term" },
  {
    key: "residencePerTerm",
    label: "Residence and meal plan",
    per: "term",
    when: "residence",
    hint: "First-year rooms usually come with a required meal plan.",
  },
  { key: "rentMonthly", label: "Rent", per: "month", when: "off-campus", hint: "Your share." },
  { key: "groceriesMonthly", label: "Groceries and eating out", per: "month", when: "off-campus" },
  {
    key: "everydayMonthly",
    label: "Everyday spending",
    per: "month",
    hint: "Phone, transit, clothes, going out. Not food or rent.",
  },
];

/** Typical room rent when we don't know the city: the middle of all cities' averages. */
function medianRoomRent(): number {
  const rooms = REFERENCE.rent.filter((r) => r.unitType === "Room").map((r) => r.monthlyCents);
  rooms.sort((a, b) => a - b);
  return rooms[Math.floor(rooms.length / 2)] ?? 80_000;
}

/**
 * Setting up your profile and your first plan are one flow (docs/10: first chart in about a
 * minute). It opens empty from the home page, or prefilled from the Profile page to edit.
 */
export function SetupFlow() {
  const router = useRouter();
  const { plan: existing, profile, setPlan } = usePlanStore();
  const saved = profile.setup;
  const editing = Boolean(existing && saved);
  const [step, setStep] = useState(0);
  const moved = useRef(false);

  const [schoolId, setSchoolId] = useState(profile.schoolId ?? "waterloo");
  const school = findSchool(schoolId);
  const [province, setProvince] = useState<Province>(saved?.province ?? school?.province ?? "ON");
  const [program, setProgram] = useState(profile.program ?? "");
  // Pay follows the first subject named; tuition follows the costlier one (double degrees).
  const parts = matchProgramParts(program);
  const match = parts[0]!;
  const tuitionOf = (field: string) =>
    estimateTuitionPerTerm(REFERENCE.tuition, province, field)?.amount ?? 0;
  const tuitionField = parts.reduce(
    (best, p) => (tuitionOf(p.fieldOfStudy) > tuitionOf(best) ? p.fieldOfStudy : best),
    match.fieldOfStudy,
  );
  const starts = useMemo(() => upcomingTermStarts(new Date()), []);
  const [startMonth, setStartMonth] = useState<YearMonth>(
    (saved?.startMonth as YearMonth | undefined) ?? starts[1] ?? starts[0]!,
  );
  const [pattern, setPattern] = useState<TermKind[]>(
    saved?.pattern ?? [...COMMON_PATTERNS[0]!.pattern],
  );
  const [housingByYear, setHousingByYear] = useState<Housing[]>(
    saved?.housingByYear ?? ["residence", "off-campus"],
  );
  const [edited, setEdited] = useState<Partial<StudyCosts>>(saved?.costs ?? {});
  const [hourly, setHourly] = useState<number | null>(saved?.hourlyPay ?? null);
  const [money, setMoney] = useState(saved?.startingBalance ?? 0);
  const [hours, setHours] = useState(saved?.hoursPerWeek ?? DEFAULT_HOURS_PER_WEEK);
  const [aid, setAid] = useState<{ grant: number; loan: number } | null>(saved?.aid ?? null);
  const aidName = province === "ON" ? "OSAP" : "student aid";

  const rentEstimate = school?.rentCity ? estimateRent(REFERENCE.rent, school.rentCity) : null;
  const estimates = estimateStudyCosts(
    REFERENCE,
    province,
    tuitionField,
    rentEstimate ?? {
      amount: medianRoomRent(),
      source: "Middle of Statistics Canada's average room rents across cities",
    },
  );
  const costs: StudyCosts = { ...estimates.costs, ...edited };
  const payEstimate = estimateHourlyPay(REFERENCE.wages, match.roleCategory, province, "low");

  // School years that have a study term, with the terms in each (for the "where you live" step).
  const years = (() => {
    const slots = termsFromPattern(startMonth, pattern).filter((s) => s.kind === "study");
    const first = slots[0]?.startMonth ?? startMonth;
    const out: { index: number; terms: string[] }[] = [];
    for (const s of slots) {
      const index = schoolYearIndex(first, s.startMonth);
      let year = out.find((y) => y.index === index);
      if (!year) out.push((year = { index, terms: [] }));
      year.terms.push(termLabel(s.startMonth, school?.seasonNames));
    }
    return out;
  })();
  const housingFor = (index: number): Housing =>
    housingByYear[Math.min(index, housingByYear.length - 1)] ?? "off-campus";
  const usedHousing = new Set(years.map((y) => housingFor(y.index)));

  const focusHeading = useCallback((el: HTMLHeadingElement | null) => {
    if (el && moved.current) el.focus();
  }, []);
  const go = (next: number) => {
    moved.current = true;
    setStep(next);
  };

  const schoolGroups = (Object.keys(PROVINCE_NAMES) as Province[])
    .map((p) => ({
      label: PROVINCE_NAMES[p],
      options: SCHOOLS.filter((s) => s.province === p).map((s) => ({ value: s.id, label: s.name })),
    }))
    .filter((g) => g.options.length > 0);

  const answers = (housing: Housing[]): FirstRunAnswers => ({
    province,
    fieldOfStudy: tuitionField,
    roleCategory: match.roleCategory,
    city: school?.rentCity,
    startMonth,
    pattern,
    monthlyRent: costs.rentMonthly,
    startingBalance: money,
    housingByYear: housing,
    costs,
    hourlyPay: hourly ?? undefined,
    hoursPerWeek: hours,
    aidPerTerm: aid ?? undefined,
  });

  // The engine's take-home for the first work term, shown live on the pay step.
  const payPreview = (() => {
    if (step !== 4 || !pattern.includes("work")) return null;
    try {
      const plan = parsePlan(planFromFirstRun(answers(housingByYear), REFERENCE));
      const first = plan.terms.find((t) => t.kind === "work");
      return first ? (workTermMonthly(plan, runPlan(plan).tax)[first.id] ?? null) : null;
    } catch {
      return null;
    }
  })();

  function finish() {
    const lastYear = years.at(-1)?.index ?? 0;
    const housing = Array.from({ length: lastYear + 1 }, (_, i) => housingFor(i));
    const setup: Setup = {
      province,
      startMonth,
      pattern,
      housingByYear: housing,
      costs,
      hourlyPay: hourly,
      hoursPerWeek: hours,
      startingBalance: money,
      aid,
    };
    const next = planFromFirstRun(answers(housing), REFERENCE);
    if (school?.seasonNames) next.seasonNames = school.seasonNames;
    setPlan(rebuildPlan(next, existing), {
      ...profile,
      schoolId: school?.id,
      programAreaId: match.areaId,
      program: program.trim() || undefined,
      rentCity: school?.rentCity,
      setup,
    });
    router.push("/plan");
  }

  const headings = [
    "Where do you study?",
    "When are you at school and at work?",
    "Where will you live while at school?",
    "What school costs you",
    "Co-op pay, student aid and money",
  ];

  return (
    <div className="max-w-2xl">
      <div className="mb-8">
        <p className="text-sm text-muted" id="progress-label">
          Step {step + 1} of {STEPS.length}: {STEPS[step]}
        </p>
        <ol aria-hidden="true" className="mt-3 flex gap-1.5">
          {STEPS.map((s, i) => (
            <li
              key={s}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors duration-200",
                i <= step ? "bg-ink" : "bg-border",
              )}
            />
          ))}
        </ol>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (step < STEPS.length - 1) go(step + 1);
          else finish();
        }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-5"
          >
            <h2 ref={focusHeading} tabIndex={-1} className="text-2xl font-semibold outline-none">
              {headings[step]}
            </h2>

            {step === 0 ? (
              <>
                <SelectField
                  label="School"
                  value={schoolId}
                  onChange={(id) => {
                    setSchoolId(id);
                    const s = findSchool(id);
                    if (s) setProvince(s.province);
                    // A new city means a new rent estimate, unless the student typed their own.
                    setEdited((c) => {
                      const next = { ...c };
                      delete next.rentMonthly;
                      return next;
                    });
                  }}
                  groups={[
                    ...schoolGroups,
                    {
                      label: "Other",
                      options: [{ value: NOT_LISTED, label: "My school isn't listed" }],
                    },
                  ]}
                  hint="Type to jump to your school."
                />
                <ProgramField
                  value={program}
                  onChange={setProgram}
                  matched={match.matched}
                  double={parts.length > 1}
                />
                <SelectField
                  label="Province you study in"
                  value={province}
                  onChange={(p) => setProvince(p as Province)}
                  options={PROVINCES.map((p) => ({ value: p, label: PROVINCE_NAMES[p] }))}
                  hint={
                    province === "QC"
                      ? "Quebec tax isn't supported yet. Your plan will show pay before tax."
                      : "Sets the tax rules. You can change it for any year later."
                  }
                />
              </>
            ) : null}

            {step === 1 ? (
              <>
                <SelectField
                  label="First term in your plan"
                  value={startMonth}
                  onChange={(m) => setStartMonth(m as YearMonth)}
                  options={starts.map((m) => ({
                    value: m,
                    label: termLabel(m, school?.seasonNames),
                  }))}
                />
                <TermLine
                  startMonth={startMonth}
                  pattern={pattern}
                  onChange={setPattern}
                  seasonNames={school?.seasonNames}
                />
              </>
            ) : null}

            {step === 2 ? (
              <>
                <p className="text-muted">
                  Most students live in residence in first year, then rent with friends. Pick for
                  each school year.
                </p>
                {years.map((y) => (
                  <fieldset key={y.index} className="flex flex-col gap-3">
                    <legend className="mb-2 font-medium">
                      Year {y.index + 1}{" "}
                      <span className="font-normal text-muted">· {y.terms.join(", ")}</span>
                    </legend>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {HOUSING.map(({ value, label, detail, Icon }) => (
                        <label
                          key={value}
                          className="flex cursor-pointer flex-col gap-1 rounded-input border border-border-strong bg-surface p-3 transition-colors has-[:checked]:border-brand has-[:checked]:bg-tint-lavender has-[:checked]:text-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand"
                        >
                          <input
                            type="radio"
                            className="sr-only"
                            name={`housing-${y.index}`}
                            value={value}
                            checked={housingFor(y.index) === value}
                            onChange={() =>
                              setHousingByYear((h) => {
                                const out = Array.from(
                                  { length: Math.max(h.length, y.index + 1) },
                                  (_, i) => h[Math.min(i, h.length - 1)] ?? "off-campus",
                                );
                                out[y.index] = value;
                                return out;
                              })
                            }
                          />
                          <span className="flex items-center gap-2 font-medium">
                            <Icon aria-hidden="true" className="size-4" /> {label}
                          </span>
                          <span className="text-sm opacity-80">{detail}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}
              </>
            ) : null}

            {step === 3 ? (
              <>
                <p className="text-muted">
                  We filled these in from public data for {PROVINCE_NAMES[province]}
                  {match.matched && program ? ` and ${program.trim()}` : ""}. Check each one and
                  change anything you know better. You can fine-tune single terms later.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {COST_LINES.filter((l) => !l.when || usedHousing.has(l.when)).map((line) => (
                    <MoneyField
                      key={line.key}
                      label={line.label}
                      value={costs[line.key]}
                      onChange={(v) => setEdited((c) => ({ ...c, [line.key]: v }))}
                      suffix={line.per === "term" ? "/ term" : "/ month"}
                      hint={line.hint}
                      aside={
                        edited[line.key] === undefined ? (
                          <EstimateBadge source={estimates.sources[line.key]} />
                        ) : null
                      }
                    />
                  ))}
                </div>
                <div className="rounded-card border border-border bg-surface p-4">
                  <h3 className="font-medium">A 4-month school term, all in</h3>
                  <ul className="mt-2 grid gap-1">
                    {HOUSING.filter((h) => usedHousing.has(h.value)).map((h) => (
                      <li key={h.value} className="flex justify-between gap-4">
                        <span className="text-muted">{h.label}</span>
                        <span className="font-mono tabular-nums">
                          {formatMoney(studyTermCost(costs, h.value))}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            ) : null}

            {step === 4 ? (
              <>
                <MoneyField
                  label="Co-op pay per hour"
                  value={hourly ?? payEstimate?.amount ?? 2_000}
                  onChange={setHourly}
                  suffix="/ hour"
                  aside={
                    hourly === null ? (
                      <EstimateBadge source={payEstimate?.source ?? "Typical starting co-op pay"} />
                    ) : null
                  }
                  hint="Before tax. First co-op jobs often pay less than this estimate, and pay usually rises each term. Set each work term's exact pay later."
                />
                <HoursField value={hours} onChange={setHours} />
                {payPreview ? (
                  <p className="rounded-card bg-tint-mint p-4 text-sm" aria-live="polite">
                    That&apos;s about{" "}
                    <span className="font-semibold tabular-nums">
                      {formatMoney(payPreview.grossPerMonth)}
                    </span>{" "}
                    a month before tax, and about{" "}
                    <span className="font-semibold tabular-nums">
                      {formatMoney(payPreview.takeHomePerMonth)}
                    </span>{" "}
                    a month after income tax, CPP and EI (an estimate).
                  </p>
                ) : null}
                <fieldset className="grid gap-3">
                  <legend className="font-medium">
                    Are you getting {aidName === "OSAP" ? "OSAP" : "student aid (grants or loans)"}?
                  </legend>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { yes: false, label: "No" },
                      { yes: true, label: "Yes" },
                    ].map(({ yes, label }) => (
                      <label
                        key={label}
                        className="relative flex cursor-pointer items-center justify-center rounded-input border border-border-strong bg-surface p-3 font-medium transition-colors has-[:checked]:border-brand has-[:checked]:bg-tint-lavender has-[:checked]:text-brand has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand"
                      >
                        <input
                          type="radio"
                          className="sr-only"
                          name="aid"
                          checked={(aid !== null) === yes}
                          onChange={() => setAid(yes ? (aid ?? { grant: 0, loan: 0 }) : null)}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                  {aid ? (
                    <div className="grid gap-4 rounded-card bg-tint-lavender p-4">
                      <p className="text-sm text-muted">
                        Type what your {aidName} notice says for one school term. If one application
                        covers two terms, split it: {aidName} usually pays part at the start and the
                        rest halfway through.{" "}
                        {province === "ON" ? (
                          <>
                            No notice yet?{" "}
                            <a
                              href={OSAP_REPAYMENT.aidEstimatorUrl}
                              className="font-medium text-brand underline underline-offset-2"
                              rel="noreferrer"
                              target="_blank"
                            >
                              OSAP&apos;s Aid Estimator (opens in a new tab)
                            </a>{" "}
                            gives a first number.
                          </>
                        ) : null}
                      </p>
                      <MoneyField
                        label="Grants per school term"
                        value={aid.grant}
                        onChange={(grant) => setAid({ ...aid, grant })}
                        hint="Money you don't pay back."
                      />
                      <MoneyField
                        label="Loans per school term"
                        value={aid.loan}
                        onChange={(loan) => setAid({ ...aid, loan })}
                        hint="Interest-free while you're in school or on co-op. You pay it back after you finish."
                      />
                    </div>
                  ) : null}
                </fieldset>
                <MoneyField
                  label="Money you have now"
                  value={money}
                  onChange={setMoney}
                  allowNegative
                  hint="Chequing and savings you can spend, minus anything you owe on a credit card."
                />
                {editing ? (
                  <p className="text-sm text-muted">
                    Updating resets pay, rent, costs and student aid on every term to these values.
                    Job details, bonuses, scholarships and one-time items you added are kept.
                  </p>
                ) : null}
              </>
            ) : null}
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 flex items-center gap-3">
          {step > 0 ? (
            <Button type="button" variant="secondary" onClick={() => go(step - 1)}>
              <ArrowLeft aria-hidden="true" /> Back
            </Button>
          ) : null}
          <Button type="submit">
            {step < STEPS.length - 1 ? (
              <>
                Next <ArrowRight aria-hidden="true" />
              </>
            ) : editing ? (
              "Update my plan"
            ) : (
              "See my plan"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}

/** Hours a week: most co-op jobs are full time, so 37.5 is the default. */
function HoursField({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <Field
      label="Hours a week"
      hint="Most co-op jobs are full time, 35 to 40 hours a week. 37.5 is the usual."
    >
      {({ id, describedBy }) => (
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={1}
          max={80}
          step={0.5}
          className={cn(inputClass, "w-32")}
          value={value}
          aria-describedby={describedBy}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (Number.isFinite(n) && n >= 1 && n <= 80) onChange(n);
          }}
        />
      )}
    </Field>
  );
}

/** A free-text program box with suggestions: schools name programs differently. */
function ProgramField({
  value,
  onChange,
  matched,
  double,
}: {
  value: string;
  onChange: (v: string) => void;
  matched: boolean;
  double: boolean;
}) {
  const listId = useId();
  return (
    <Field
      label="Program"
      hint={
        value.trim() && !matched
          ? "We'll use the average for all programs until you add your own tuition and pay."
          : double
            ? "A double degree: tuition uses the costlier of the two programs, and pay uses the first one you named. You can change both."
            : "Type your program, e.g. Commerce or Software Engineering. Used for tuition and pay estimates."
      }
    >
      {({ id, describedBy }) => (
        <>
          <input
            id={id}
            className={inputClass}
            value={value}
            maxLength={120}
            list={listId}
            autoComplete="off"
            aria-describedby={describedBy}
            onChange={(e) => onChange(e.target.value)}
          />
          <datalist id={listId}>
            {PROGRAM_SUGGESTIONS.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
        </>
      )}
    </Field>
  );
}
