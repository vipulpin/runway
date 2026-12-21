import { REFERENCE } from "@/data/reference";
import { planFromFirstRun } from "@/engine/first-run";
import { termLabel } from "@/engine/months";
import { runPlan } from "@/engine/plan";
import { parsePlan } from "@/engine/schema";
import { yearSummaries } from "@/engine/years";
import { YearView } from "./plan/year-view";

/**
 * A live example on the landing page, built by the real engine from typical first-run answers.
 * A server component: the engine and reference data run at build time, so the browser only gets
 * the chart and its numbers.
 */
export function LandingSample() {
  const { result, labels } = (() => {
    const plan = parsePlan(
      planFromFirstRun(
        {
          province: "ON",
          fieldOfStudy: "Business, management and public administration",
          roleCategory: "business-analysis",
          startMonth: "2027-01",
          pattern: ["study", "work", "study", "work", "study", "work", "study"],
          monthlyRent: 80_000,
          startingBalance: 1_200_000,
        },
        REFERENCE,
      ),
    );
    return {
      result: runPlan(plan),
      labels: Object.fromEntries(plan.terms.map((t) => [t.id, termLabel(t.startMonth)])),
    };
  })();
  return (
    <YearView
      years={yearSummaries(result.cashflow)}
      termLabels={labels}
      title="Example: a business student in Ontario"
    />
  );
}
