import type { PlanInput } from "@/engine/schema";

/**
 * Remove what the AI doesn't need before a plan leaves the browser (docs/03: send only what is needed):
 * role titles, company names and the student's own labels for one-time items. Run on the client
 * before sending, and again on the server in case an old client sends more.
 */
export function redactForAi<T extends PlanInput>(plan: T): T {
  return {
    ...plan,
    terms: plan.terms.map((t) => {
      if (t.kind !== "work") return t;
      const rest = { ...t };
      delete rest.roleTitle;
      delete rest.company;
      return rest;
    }),
    oneTimeItems: (plan.oneTimeItems ?? []).map((item) => ({ ...item, label: "one-time item" })),
  };
}
