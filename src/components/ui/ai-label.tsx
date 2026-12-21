"use client";

import { Sparkles } from "lucide-react";
import { Tooltip } from "radix-ui";

const EXPLAIN =
  "An AI put your plan's numbers into words. Every number it writes is checked against the app's own math. If one doesn't match, you see the app's sentence instead.";

/** Marks text written by the AI (docs/03). The explanation is also the accessible description. */
export function AiLabel() {
  return (
    <Tooltip.Provider delayDuration={150}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <button
            type="button"
            className="inline-flex min-h-6 items-center gap-1 rounded-full border border-border-strong px-2 text-left text-xs font-medium text-muted"
            aria-label={`Written by AI from your plan's numbers. ${EXPLAIN}`}
          >
            <Sparkles aria-hidden="true" className="size-3" />
            Written by AI from your plan&apos;s numbers
          </button>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content
            sideOffset={6}
            className="z-50 max-w-xs rounded-input border border-border bg-surface px-3 py-2 text-sm text-ink shadow-card"
          >
            {EXPLAIN}
            <Tooltip.Arrow className="fill-surface" />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
