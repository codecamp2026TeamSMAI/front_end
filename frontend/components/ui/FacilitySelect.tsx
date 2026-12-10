import type { Facility } from "@/types";
import { inputClass } from "./FormField";

export interface FacilitySelectProps {
  id: string;
  label?: string;
  facilities: Facility[];
  /** Selected facility id, or "" for "all" (only when `allLabel` is given). */
  value: number | "";
  onChange: (value: number | "") => void;
  /** When set, adds an "all facilities" option with this label (for filters). */
  allLabel?: string;
  className?: string;
}

export function FacilitySelect({
  id,
  label = "Obiekt",
  facilities,
  value,
  onChange,
  allLabel,
  className = "",
}: FacilitySelectProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
        className={inputClass}
      >
        {allLabel !== undefined && <option value="">{allLabel}</option>}
        {facilities.map((f) => (
          <option key={f.id} value={f.id}>
            {f.name}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Lookup helper for tables: facility id -> name (falls back to "Obiekt #id"). */
export function facilityName(facilities: Facility[] | null, id: number): string {
  return facilities?.find((f) => f.id === id)?.name ?? `Obiekt #${id}`;
}
