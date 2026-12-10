import type { ReactNode } from "react";

/** Shared look for <input> and <select>. Add `border-red-500` via `invalid` helpers. */
export const inputClass =
  "mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2.5 text-base focus:outline-2 focus:outline-forest aria-[invalid=true]:border-red-500";

export interface FormFieldProps {
  label: string;
  htmlFor: string;
  /** Validation message shown under the control. Give the control aria-describedby={`${htmlFor}-error`}. */
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  className = "",
  children,
}: FormFieldProps) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="text-sm font-semibold">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && (
        <p id={`${htmlFor}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
