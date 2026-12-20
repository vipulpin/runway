import { dollars } from "./money";
import type { YearMonth } from "./months";
import {
  estimateHourlyPay,
  estimateTuitionPerTerm,
  type TuitionRow,
  type WageRow,
} from "./estimates";
import { PLAN_SCHEMA_VERSION, type PlanInput, type Province } from "./schema";
import { type TermKind, termsFromPattern } from "./sequence";

/** docs/09 #3: $800 a month for food, phone, transit and personal spending. An estimate. */
export const DEFAULT_MONTHLY_LIVING = dollars(800);
/** Used only when no Job Bank wage exists for the role category anywhere. Clearly an estimate. */
const FALLBACK_HOURLY = dollars(20);

export interface FirstRunAnswers {
  province: Province;
  /** StatCan field of study for tuition, e.g. "Engineering". */
  fieldOfStudy: string;
  /** Role category for Job Bank wages, e.g. "software". */
  roleCategory: string;
  city?: string;
  startMonth: YearMonth;
  pattern: readonly TermKind[];
  monthlyRent: number;
  startingBalance: number;
  monthlyLiving?: number;
}

export interface ReferenceData {
  tuition: readonly TuitionRow[];
  wages: readonly WageRow[];
}

/**
 * The first plan from the five first-run answers (docs/01). Everything not asked is filled with a
 * labelled estimate: tuition from Statistics Canada, pay from Job Bank's low wage, living costs
 * from the default. The student can replace any of them later.
 */
export function planFromFirstRun(answers: FirstRunAnswers, data: ReferenceData): PlanInput {
  const tuition = estimateTuitionPerTerm(data.tuition, answers.province, answers.fieldOfStudy);
  const pay = estimateHourlyPay(data.wages, answers.roleCategory, answers.province, "low");
  let study = 0;
  let work = 0;

  const terms = termsFromPattern(answers.startMonth, answers.pattern).map((slot) => {
    if (slot.kind === "study") {
      study += 1;
      return {
        kind: "study" as const,
        id: `study-${study}`,
        startMonth: slot.startMonth,
        lengthMonths: slot.lengthMonths,
        city: answers.city,
        province: answers.province,
        tuition: tuition?.amount ?? 0,
        tuitionSource: tuition ? ("statcan" as const) : ("typed" as const),
        monthlyRent: answers.monthlyRent,
      };
    }
    work += 1;
    return {
      kind: "work" as const,
      id: `work-${work}`,
      startMonth: slot.startMonth,
      lengthMonths: slot.lengthMonths,
      roleCategory: answers.roleCategory,
      city: answers.city,
      province: answers.province,
      pay: {
        type: "hourly" as const,
        amount: pay?.amount ?? FALLBACK_HOURLY,
        hoursPerWeek: 37.5,
        frequency: "biweekly" as const,
        source: "jobbank" as const,
      },
      monthlyRent: answers.monthlyRent,
    };
  });

  return {
    schemaVersion: PLAN_SCHEMA_VERSION,
    startingBalance: answers.startingBalance,
    defaults: {
      monthlyRent: answers.monthlyRent,
      monthlyLiving: answers.monthlyLiving ?? DEFAULT_MONTHLY_LIVING,
    },
    homeProvince: answers.province,
    terms,
  };
}
