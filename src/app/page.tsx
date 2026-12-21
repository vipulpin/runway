import Link from "next/link";
import { LandingSample } from "@/components/landing-sample";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col items-start px-4 py-16 sm:px-6 sm:py-24">
      <h1 className="max-w-3xl font-display text-5xl leading-[1.02] sm:text-[4.5rem]">
        See if your money lasts through co-op.
      </h1>
      <p className="mt-5 max-w-xl text-lg text-muted">
        Tuition, rent, co-op pay and tax refunds, term by term. Five questions, about a minute.
      </p>
      <Button asChild className="mt-8">
        <Link href="/start">Build my plan — 1 minute</Link>
      </Button>
      <p className="mt-4 text-sm text-muted">Free. Your plan stays in your browser.</p>
      <div className="mt-14 w-full">
        <LandingSample />
      </div>
    </div>
  );
}
