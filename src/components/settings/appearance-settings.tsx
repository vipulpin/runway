"use client";

import { useTheme } from "next-themes";
import { useId, useSyncExternalStore } from "react";
import { usePreferences } from "@/store/preferences";

const noopSubscribe = () => () => {};

interface Option<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

const THEME_OPTIONS: Option<string>[] = [
  { value: "system", label: "Match my device" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

const MOTION_OPTIONS: Option<"system" | "reduce">[] = [
  { value: "system", label: "Match my device", hint: "Follows your operating system's setting." },
  { value: "reduce", label: "Reduce motion", hint: "Changes appear instantly, with no animation." },
];

export function AppearanceSettings() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const motion = usePreferences((s) => s.motion);
  const setMotion = usePreferences((s) => s.setMotion);

  return (
    <section
      aria-labelledby="appearance-title"
      className="rounded-card border border-border bg-surface p-6 shadow-card"
    >
      <h2 id="appearance-title" className="text-xl font-semibold">
        Appearance
      </h2>
      <div className="mt-4 grid gap-6 sm:grid-cols-2">
        <RadioGroup
          legend="Theme"
          name="theme"
          options={THEME_OPTIONS}
          value={mounted ? (theme ?? "system") : "system"}
          onChange={setTheme}
        />
        <RadioGroup
          legend="Motion"
          name="motion"
          options={MOTION_OPTIONS}
          value={motion}
          onChange={setMotion}
        />
      </div>
    </section>
  );
}

/** Native radio inputs: arrow keys, Space and screen readers all work with no extra code. */
function RadioGroup<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: Option<T>[];
  value: string;
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <fieldset>
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="mt-2 grid gap-1">
        {options.map((option) => {
          const inputId = `${id}-${option.value}`;
          const hintId = option.hint ? `${inputId}-hint` : undefined;
          return (
            <div key={option.value} className="flex items-start gap-3 rounded-input py-2">
              <input
                type="radio"
                id={inputId}
                name={name}
                value={option.value}
                checked={value === option.value}
                onChange={() => onChange(option.value)}
                aria-describedby={hintId}
                className="mt-0.5 size-5 shrink-0 accent-brand"
              />
              <div>
                <label htmlFor={inputId} className="cursor-pointer">
                  {option.label}
                </label>
                {option.hint ? (
                  <p id={hintId} className="text-sm text-muted">
                    {option.hint}
                  </p>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
