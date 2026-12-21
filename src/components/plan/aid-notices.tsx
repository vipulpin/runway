import { Info } from "lucide-react";
import type { StudentAidNotice } from "@/engine/student-aid";
import { PROVINCE_NAMES } from "@/data/provinces";
import { formatMoney } from "@/lib/money-input";

/**
 * F7: co-op pay and provincial student aid, said once, with the affected terms listed.
 * Warns and links only (docs/02).
 */
export function AidNotices({ notices }: { notices: StudentAidNotice[] }) {
  const [first] = notices;
  if (!first) return null;
  const program = first.program ?? "Student aid";
  return (
    <section
      aria-labelledby="aid-heading"
      className="rounded-card border border-warning/50 bg-tint-peach p-5"
    >
      <h2 id="aid-heading" className="flex items-center gap-2 text-lg font-semibold">
        <Info aria-hidden="true" className="size-5 text-warning" />
        Co-op pay and student aid
      </h2>
      <p className="mt-2 max-w-prose">
        {first.program && first.threshold !== undefined ? (
          <>
            {program} looks at your income, so co-op pay can lower it. Income you earn during a
            study period you get {program} for counts once it&apos;s over{" "}
            {formatMoney(first.threshold)} a term. Report co-op pay when {program} asks.{" "}
            {first.link ? (
              <a href={first.link} className="underline underline-offset-2" rel="noreferrer">
                {program}&apos;s rule
              </a>
            ) : null}
          </>
        ) : (
          <>
            Co-op pay can lower provincial student aid. Check how{" "}
            {PROVINCE_NAMES[first.province]}&apos;s student aid program counts it, and report it as
            they ask.
          </>
        )}
      </p>
      <ul className="mt-3 grid gap-1 text-sm" aria-label="Terms with aid after a work term">
        {notices.map((n) => (
          <li key={n.studyTermId}>
            <span className="font-medium">{n.studyTermLabel}</span>
            <span className="text-muted">
              {" "}
              after {n.workTermLabels.join(" and ")}: about {formatMoney(n.coopGross)} co-op pay
              before tax (an estimate)
            </span>
          </li>
        ))}
      </ul>
      {first.unverified && first.threshold !== undefined ? (
        <p className="mt-3 text-sm text-muted">
          The {formatMoney(first.threshold)} figure comes from an older {program} page and may have
          changed. Your school&apos;s financial aid office can confirm it.
        </p>
      ) : null}
    </section>
  );
}
