import type { ReservationStatus } from "@/types";

// Colour + icon + text, so the status never relies on colour alone.
const config: Record<ReservationStatus, { label: string; icon: string; classes: string }> = {
  pending: {
    label: "Oczekuje na płatność",
    icon: "◷",
    classes: "bg-amber-100 text-amber-900 ring-amber-300",
  },
  paid: { label: "Opłacona", icon: "✓", classes: "bg-green-100 text-green-900 ring-green-300" },
  expired: { label: "Wygasła", icon: "⌛", classes: "bg-gray-200 text-gray-800 ring-gray-400" },
  cancelled: { label: "Anulowana", icon: "✕", classes: "bg-red-100 text-red-900 ring-red-300" },
};

export const reservationStatusLabels: Record<ReservationStatus, string> = {
  pending: config.pending.label,
  paid: config.paid.label,
  expired: config.expired.label,
  cancelled: config.cancelled.label,
};

export function ReservationStatusBadge({
  status,
  className = "",
}: {
  status: ReservationStatus;
  className?: string;
}) {
  const { label, icon, classes } = config[status] ?? config.expired;
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${classes} ${className}`}
    >
      <span aria-hidden="true">{icon}</span>
      {label}
    </span>
  );
}
