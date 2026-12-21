"use client";

import { Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { AccuracyCard } from "@/engine/accuracy";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money-input";

/** "Improve accuracy" (docs/01): the 3 estimates that matter most, with how much they could matter. */
export function AccuracyCards({
  cards,
  onOpen,
}: {
  cards: AccuracyCard[];
  onOpen: (termId: string) => void;
}) {
  return (
    <section aria-labelledby="accuracy-heading">
      <h2 id="accuracy-heading" className="text-lg font-semibold">
        Make it more accurate
      </h2>
      {cards.length === 0 ? (
        <p className="mt-2 text-muted">Every number in your plan is your own. Nice.</p>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-3">
          <AnimatePresence initial={false} mode="popLayout">
            {cards.map((c) => (
              <motion.li
                key={c.id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 shadow-card"
              >
                <Sparkles aria-hidden="true" className="size-4 text-brand" />
                <p className="font-medium">{c.title}</p>
                <p className="text-sm text-muted">
                  Could change your lowest balance by up to {formatMoney(c.impact)}.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-auto self-start"
                  onClick={() => onOpen(c.termId)}
                >
                  Add it
                </Button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </section>
  );
}
