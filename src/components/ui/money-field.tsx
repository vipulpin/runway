"use client";

import { useState } from "react";
import { formatMoney, parseMoney } from "@/lib/money-input";
import { Field, inputClass } from "./field";

interface MoneyFieldProps {
  label: string;
  /** Integer cents. */
  value: number;
  onChange: (cents: number) => void;
  hint?: React.ReactNode;
  aside?: React.ReactNode;
  allowNegative?: boolean;
  /** Shown after the box, e.g. "/ month". */
  suffix?: string;
  className?: string;
}

/**
 * Typed money input (docs/04): accepts 1200, 1,200, $1,200 or 1.2k. Shows "$1,200" when not
 * editing. Updates the plan as soon as the text is a valid amount, so the chart moves live.
 * The text is left alone on focus (the parser accepts "$1,200"), so select-all-and-type works.
 */
export function MoneyField({
  label,
  value,
  onChange,
  hint,
  aside,
  allowNegative = false,
  suffix,
  className,
}: MoneyFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const shown = draft ?? formatMoney(value, { showCents: value % 100 !== 0 });

  return (
    <Field label={label} hint={hint} error={error} aside={aside} className={className}>
      {({ id, describedBy, invalid }) => (
        <div className="flex items-center gap-2">
          <input
            id={id}
            className={inputClass + " font-mono tabular-nums"}
            inputMode="decimal"
            autoComplete="off"
            value={shown}
            aria-describedby={describedBy}
            aria-invalid={invalid}
            onChange={(e) => {
              const text = e.target.value;
              setDraft(text);
              const cents = parseMoney(text, { allowNegative });
              if (cents !== null) {
                setError(null);
                onChange(cents);
              }
            }}
            onBlur={() => {
              const cents = draft === null ? value : parseMoney(draft, { allowNegative });
              if (cents === null) {
                setError(
                  `Type an amount like 1200 or $1,200.${allowNegative ? "" : " It can't be negative."}`,
                );
                return;
              }
              setError(null);
              setDraft(null);
            }}
          />
          {suffix ? <span className="shrink-0 text-sm text-muted">{suffix}</span> : null}
        </div>
      )}
    </Field>
  );
}
