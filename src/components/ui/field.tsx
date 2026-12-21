import { useId } from "react";
import { cn } from "@/lib/utils";

/** Shared input look: 44 px tall, 10 px radius, a 3:1 border (WCAG 1.4.11). */
export const inputClass =
  "h-11 w-full rounded-input border border-border-strong bg-surface px-3 text-base text-ink placeholder:text-muted aria-[invalid=true]:border-negative";

interface FieldProps {
  label: string;
  hint?: React.ReactNode;
  error?: string | null;
  /** Rendered next to the label, e.g. an Estimate badge. */
  aside?: React.ReactNode;
  className?: string;
  children: (ids: {
    id: string;
    describedBy: string | undefined;
    invalid: boolean;
  }) => React.ReactNode;
}

/** Label above the input, then hint and error, all linked with aria-describedby (docs/05). */
export function Field({ label, hint, error, aside, className, children }: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy =
    [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {aside}
      </div>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {hint ? (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-sm font-medium text-negative" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
