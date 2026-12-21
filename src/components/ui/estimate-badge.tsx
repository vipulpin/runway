"use client";

import { Info } from "lucide-react";
import { Tooltip } from "radix-ui";

/**
 * "Estimate" badge (docs/04): the source shows on hover and on keyboard focus. The source is also
 * the badge's accessible description, so screen readers hear it without opening the tooltip.
 */
export function EstimateBadge({ source }: { source: string }) {
  return (
    <Tooltip.Provider delayDuration={150}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <button
            type="button"
            className="inline-flex min-h-6 items-center gap-1 rounded-full border border-border-strong px-2 text-xs font-medium text-muted"
            aria-label={`Estimate. Source: ${source}`}
          >
            <Info aria-hidden="true" className="size-3" />
            Estimate
          </button>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content
            sideOffset={6}
            className="z-50 max-w-xs rounded-input border border-border bg-surface px-3 py-2 text-sm text-ink shadow-card"
          >
            {source}
            <Tooltip.Arrow className="fill-surface" />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
