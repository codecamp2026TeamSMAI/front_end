import type { FacilityState } from "@/types";

export interface StatusBadgeProps {
  state: FacilityState;
  className?: string;
}

// Each state has its own colour AND a text label + icon, so meaning never relies on colour alone.
const config: Record<FacilityState, { label: string; icon: string; classes: string }> = {
  free: { label: "Wolne", icon: "✓", classes: "bg-green-100 text-green-900 ring-green-300" },
  booked: { label: "Zajęte", icon: "●", classes: "bg-red-100 text-red-900 ring-red-300" },
  school_hours: {
    label: "Godziny szkolne",
    icon: "◷",
    classes: "bg-amber-100 text-amber-900 ring-amber-300",
  },
  closed: { label: "Zamknięte", icon: "✕", classes: "bg-gray-200 text-gray-800 ring-gray-400" },
};

export const facilityStateLabels: Record<FacilityState, string> = {
  free: config.free.label,
  booked: config.booked.label,
  school_hours: config.school_hours.label,
  closed: config.closed.label,
};

export function StatusBadge({ state, className = "" }: StatusBadgeProps) {
  const { label, icon, classes } = config[state];
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${classes} ${className}`}
    >
      <span aria-hidden="true">{icon}</span>
      {label}
    </span>
  );
}
