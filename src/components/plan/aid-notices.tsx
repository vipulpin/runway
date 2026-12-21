import { Info } from "lucide-react";
import type { StudentAidNotice } from "@/engine/student-aid";
import { PROVINCE_NAMES } from "@/data/provinces";
import { formatMoney } from "@/lib/money-input";

/** F7: co-op pay and provincial student aid. Warns and links only (docs/02). */
export function AidNotices({ notices }: { notices: StudentAidNotice[] }) {
  if (notices.length === 0) return null;
  return (
    <section
      aria-labelledby="aid-heading"
      className="rounded-card border border-warning/60 bg-surface p-5"
    >
      <h2 id="aid-heading" className="flex items-center gap-2 text-lg font-semibold">
        <Info aria-hidden="true" className="size-5 text-warning" />
        Co-op pay and student aid
      </h2>
      <ul className="mt-2 flex flex-col gap-3">
        {notices.map((n) => {
          const work = n.workTermLabels.join(" and ");
          const pay = `${formatMoney(n.coopGross)} before tax (an estimate)`;
          return (
            <li key={n.studyTermId} className="max-w-prose">
              {n.program && n.threshold !== undefined ? (
                <>
                  You get {n.program} in {n.studyTermLabel}, after working in {work} (about {pay}).
                  {n.program} looks at your income, so co-op pay can lower it. Income you earn
                  during a study period you get {n.program} for counts once it&apos;s over{" "}
                  {formatMoney(n.threshold)} a term. Report co-op pay when {n.program} asks.{" "}
                  {n.link ? (
                    <a href={n.link} className="underline underline-offset-2" rel="noreferrer">
                      {n.program}&apos;s rule
                    </a>
                  ) : null}
                  {n.unverified ? (
                    <span className="mt-1 block text-sm text-muted">
                      The {formatMoney(n.threshold)} figure comes from an older {n.program} page and
                      may have changed. Your school&apos;s financial aid office can confirm it.
                    </span>
                  ) : null}
                </>
              ) : (
                <>
                  You get student aid in {n.studyTermLabel} after working in {work} (about {pay}).
                  Co-op pay can lower provincial student aid for the next study term. Check how{" "}
                  {PROVINCE_NAMES[n.province]}&apos;s student aid program counts it, and report it
                  as they ask.
                </>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
