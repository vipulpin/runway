"use client";

import { ArrowLeft, ArrowRight, Minus, Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import { PROGRAM_AREAS, programArea } from "@/data/programs";
import { PROVINCE_NAMES } from "@/data/provinces";
import { REFERENCE } from "@/data/reference";
import { findSchool, SCHOOLS } from "@/data/schools";
import { estimateRent } from "@/engine/estimates";
import { planFromFirstRun } from "@/engine/first-run";
import { addMonths, termLabel, type YearMonth } from "@/engine/months";
import { PROVINCES, type Province } from "@/engine/schema";
import type { TermKind } from "@/engine/sequence";
import { Button } from "@/components/ui/button";
import { EstimateBadge } from "@/components/ui/estimate-badge";
import { MoneyField } from "@/components/ui/money-field";
import { SelectField } from "@/components/ui/select-field";
import { usePlanStore } from "@/store/plan";
import { COMMON_PATTERNS } from "./patterns";
import { upcomingTermStarts } from "./start-terms";

const NOT_LISTED = "not-listed";
const STEPS = ["Your school", "Your co-op terms", "Rent and money"] as const;
const MAX_TERMS = 16;

/** Typical room rent when we don't know the city: the middle of all cities' averages. */
function medianRoomRent(): number {
  const rooms = REFERENCE.rent.filter((r) => r.unitType === "Room").map((r) => r.monthlyCents);
  rooms.sort((a, b) => a - b);
  return rooms[Math.floor(rooms.length / 2)] ?? 80_000;
}

export function FirstRun() {
  const router = useRouter();
  const setPlan = usePlanStore((s) => s.setPlan);
  const [step, setStep] = useState(0);
  const moved = useRef(false);

  const [schoolId, setSchoolId] = useState("waterloo");
  const [province, setProvince] = useState<Province>("ON");
  const [programId, setProgramId] = useState("business");
  const starts = useMemo(() => upcomingTermStarts(new Date()), []);
  const [startMonth, setStartMonth] = useState<YearMonth>(starts[1] ?? starts[0]!);
  const [pattern, setPattern] = useState<TermKind[]>([...COMMON_PATTERNS[0]!.pattern]);
  const school = findSchool(schoolId);
  const rentEstimate = school?.rentCity ? estimateRent(REFERENCE.rent, school.rentCity) : null;
  const [rent, setRent] = useState<number | null>(null);
  const [money, setMoney] = useState(0);
  const monthlyRent = rent ?? rentEstimate?.amount ?? medianRoomRent();

  // Move focus to each new step's heading so keyboard and screen-reader users land in the right
  // place. A callback ref, because the new step mounts only after the old one has animated out.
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

  function finish() {
    const area = programArea(programId);
    const plan = planFromFirstRun(
      {
        province,
        fieldOfStudy: area.fieldOfStudy,
        roleCategory: area.roleCategory,
        city: school?.rentCity,
        startMonth,
        pattern,
        monthlyRent,
        startingBalance: money,
      },
      REFERENCE,
    );
    if (school?.seasonNames) plan.seasonNames = school.seasonNames;
    setPlan(plan, { schoolId: school?.id, programAreaId: area.id, rentCity: school?.rentCity });
    router.push("/plan");
  }

  return (
    <div className="max-w-xl">
      <div className="mb-6">
        <p className="text-sm text-muted" id="progress-label">
          Step {step + 1} of {STEPS.length}: {STEPS[step]}
        </p>
        <div
          className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border"
          role="progressbar"
          aria-labelledby="progress-label"
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-valuenow={step + 1}
        >
          <div
            className="h-full rounded-full bg-brand transition-[width] duration-200"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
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
            <h2 ref={focusHeading} tabIndex={-1} className="text-xl font-semibold outline-none">
              {step === 0
                ? "Where do you study?"
                : step === 1
                  ? "When are you at school and at work?"
                  : "Rent and money"}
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
                    setRent(null);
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
                <SelectField
                  label="Program area"
                  value={programId}
                  onChange={setProgramId}
                  options={PROGRAM_AREAS.map((p) => ({ value: p.id, label: p.label }))}
                  hint="Used to estimate tuition and co-op pay until you add your own."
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
                <fieldset className="flex flex-col gap-2">
                  <legend className="text-sm font-medium">Start from a common pattern</legend>
                  <div className="flex flex-wrap gap-2">
                    {COMMON_PATTERNS.map((p) => (
                      <Button
                        key={p.id}
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setPattern([...p.pattern])}
                      >
                        {p.label}
                      </Button>
                    ))}
                  </div>
                  <p className="text-sm text-muted">
                    Then set each term below. Not your school&apos;s official schedule.
                  </p>
                </fieldset>
                <ol className="flex flex-col gap-2" aria-label="Your terms">
                  {pattern.map((kind, i) => {
                    const label = termLabel(addMonths(startMonth, i * 4), school?.seasonNames);
                    return (
                      <li key={i}>
                        <fieldset className="flex items-center justify-between gap-3 rounded-input border border-border bg-surface px-3 py-2">
                          <legend className="sr-only">{label}</legend>
                          <span aria-hidden="true" className="text-sm font-medium">
                            {label}
                          </span>
                          <div className="flex gap-1">
                            {(["study", "work"] as const).map((k) => (
                              <label
                                key={k}
                                className="flex min-h-9 cursor-pointer items-center rounded-input border border-border-strong px-3 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand has-[:checked]:text-brand-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand"
                              >
                                <input
                                  type="radio"
                                  className="sr-only"
                                  name={`term-${i}`}
                                  value={k}
                                  checked={kind === k}
                                  onChange={() =>
                                    setPattern(pattern.map((p, j) => (j === i ? k : p)))
                                  }
                                />
                                {k === "study" ? "School" : "Work"}
                              </label>
                            ))}
                          </div>
                        </fieldset>
                      </li>
                    );
                  })}
                </ol>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={pattern.length >= MAX_TERMS}
                    onClick={() =>
                      setPattern([...pattern, pattern.at(-1) === "study" ? "work" : "study"])
                    }
                  >
                    <Plus aria-hidden="true" /> Add a term
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={pattern.length <= 1}
                    onClick={() => setPattern(pattern.slice(0, -1))}
                  >
                    <Minus aria-hidden="true" /> Remove last term
                  </Button>
                </div>
              </>
            ) : null}

            {step === 2 ? (
              <>
                <MoneyField
                  label="Monthly rent"
                  value={monthlyRent}
                  onChange={setRent}
                  suffix="/ month"
                  aside={
                    rent === null ? (
                      <EstimateBadge
                        source={
                          rentEstimate?.source ??
                          "Middle of Statistics Canada's average room rents across cities"
                        }
                      />
                    ) : null
                  }
                  hint="Your share of rent while at school. Work-term rent can differ; set it per term later."
                />
                <MoneyField
                  label="Money you have now"
                  value={money}
                  onChange={setMoney}
                  allowNegative
                  hint="Chequing and savings you can spend, minus anything you owe on a credit card."
                />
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
            ) : (
              "See my plan"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
