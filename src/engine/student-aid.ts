import { type Cents, sum } from "./money";
import { termLabel } from "./months";
import { workTermPay } from "./pay";
import { STUDENT_AID } from "./rules/student-aid";
import { vacationPayRate } from "./tax/plan-tax";
import type { Plan, Province, StudyTerm, WorkTerm } from "./schema";

export interface StudentAidNotice {
  studyTermId: string;
  studyTermLabel: string;
  province: Province;
  /** Set where the province's rule is in the rules files. */
  program?: string;
  link?: string;
  /** Gross co-op pay (with bonus) from work terms since the previous study term. */
  coopGross: Cents;
  workTermLabels: string[];
  threshold?: Cents;
  aboveThreshold?: boolean;
  /** True when the rule's figure hasn't been confirmed for the current year. */
  unverified: boolean;
}

/**
 * F7: for each study term where the student gets student aid and worked a co-op term just before,
 * say that the co-op pay may count. Warns only; never estimates the change in aid (docs/02).
 */
export function studentAidNotices(plan: Plan): StudentAidNotice[] {
  const notices: StudentAidNotice[] = [];
  let workSince: WorkTerm[] = [];
  for (const term of plan.terms) {
    if (term.kind === "work") {
      workSince.push(term);
      continue;
    }
    const study = term as StudyTerm;
    if (study.studentAid + study.aidGrant + study.aidLoan > 0 && workSince.length > 0) {
      const province = study.province ?? plan.homeProvince;
      const coopGross = sum(
        workSince.map((w) => {
          const pay = workTermPay(w, w.vacationPayIncluded ? 0 : vacationPayRate(w.province));
          return pay.grossTotal + w.signingBonus;
        }),
      );
      const rule = STUDENT_AID[province];
      notices.push({
        studyTermId: study.id,
        studyTermLabel: termLabel(study.startMonth, plan.seasonNames),
        province,
        program: rule?.program,
        link: rule?.link,
        coopGross,
        workTermLabels: workSince.map((w) => termLabel(w.startMonth, plan.seasonNames)),
        threshold: rule?.perTermThreshold,
        aboveThreshold: rule ? coopGross > rule.perTermThreshold : undefined,
        unverified: rule ? rule.meta.status !== "verified" : false,
      });
    }
    workSince = [];
  }
  return notices;
}
