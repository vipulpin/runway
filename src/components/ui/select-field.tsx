import { Field, inputClass } from "./field";

interface Option {
  value: string;
  label: string;
}

interface SelectFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options?: readonly Option[];
  groups?: readonly { label: string; options: readonly Option[] }[];
  hint?: React.ReactNode;
  aside?: React.ReactNode;
  className?: string;
}

/** A native select: type-to-search, works with every screen reader and on every phone. */
export function SelectField({
  label,
  value,
  onChange,
  options,
  groups,
  hint,
  aside,
  className,
}: SelectFieldProps) {
  return (
    <Field label={label} hint={hint} aside={aside} className={className}>
      {({ id, describedBy }) => (
        <select
          id={id}
          className={inputClass}
          value={value}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
        >
          {options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
          {groups?.map((g) => (
            <optgroup key={g.label} label={g.label}>
              {g.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      )}
    </Field>
  );
}
