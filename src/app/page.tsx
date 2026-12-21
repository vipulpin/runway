import { CalendarRange, GraduationCap, Landmark } from "lucide-react";
import Link from "next/link";
import { LandingSample } from "@/components/landing-sample";
import { Button } from "@/components/ui/button";

const FEATURES = [
  {
    icon: CalendarRange,
    title: "Year by year",
    text: "Every month of every school year, with school and work terms side by side.",
    tint: "bg-tint-lavender",
  },
  {
    icon: GraduationCap,
    title: "Costs filled in",
    text: "Tuition, fees, residence and meal plan or rent, estimated for your school. Edit anything.",
    tint: "bg-tint-peach",
  },
  {
    icon: Landmark,
    title: "Tax and OSAP, clear",
    text: "What comes off each paycheque, when your refund lands, and what your loans cost later.",
    tint: "bg-tint-mint",
  },
];

export default function LandingPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col items-start px-4 py-16 sm:px-6 sm:py-24">
      <p className="rounded-full bg-tint-lavender px-3 py-1 text-sm font-semibold text-brand">
        For co-op students in Canada
      </p>
      <h1 className="mt-5 max-w-3xl font-display text-5xl leading-[1.02] sm:text-[4.5rem]">
        See if your money <span className="underline-swoosh">lasts</span> through co-op.
      </h1>
      <p className="mt-5 max-w-xl text-lg text-muted">
        Tuition, rent, co-op pay, OSAP and tax refunds, one year at a time. Five short steps.
      </p>
      <Button asChild className="mt-8">
        <Link href="/start">Build my plan</Link>
      </Button>
      <p className="mt-4 text-sm text-muted">Free. Your plan stays in your browser.</p>
      <ul className="mt-14 grid w-full gap-3 sm:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, text, tint }) => (
          <li key={title} className={`rounded-card p-5 ${tint}`}>
            <span className="flex size-10 items-center justify-center rounded-full bg-surface shadow-card">
              <Icon aria-hidden="true" className="size-5 text-brand" />
            </span>
            <h2 className="mt-4 font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-muted">{text}</p>
          </li>
        ))}
      </ul>
      <div className="mt-10 w-full">
        <LandingSample />
      </div>
    </div>
  );
}
