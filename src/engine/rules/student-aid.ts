/**
 * Provincial student aid and co-op income (docs/02 "Student aid"). v1 warns and links; it does not
 * estimate how much aid changes. Add a province only after checking its official source.
 */
import type { Cents } from "../money";
import type { Province } from "../schema";
import type { RuleMeta } from "./meta";

export interface StudentAidRule {
  meta: RuleMeta;
  program: string;
  /** Income per study term above which the program counts it when working out aid. */
  perTermThreshold: Cents;
  /** Where the student can read the rule. */
  link: string;
}

export const STUDENT_AID: Partial<Record<Province, StudentAidRule>> = {
  ON: {
    meta: {
      jurisdiction: "ON",
      taxYear: 2022,
      source: "https://osap.gov.on.ca/dc/PRDR022650",
      alsoSee: [
        "https://uwaterloo.ca/the-centre/awards-and-financial-aid/osap-ontario-student-assistance-program/co-op-work-term-and-osap",
      ],
      checkedOn: "2026-12-20",
      status: "UNVERIFIED",
      note: "OSAP counts study-period income above $5,600 per term; schools say co-op earnings must be reported. TODO: the OSAP page found is for 2022-23. Confirm the current year's threshold on osap.gov.on.ca.",
    },
    program: "OSAP",
    perTermThreshold: 560_000,
    link: "https://osap.gov.on.ca/dc/PRDR022650",
  },
};
