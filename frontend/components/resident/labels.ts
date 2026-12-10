import type { CodeStatus, FacilityState, FacilityType, ReservationStatus } from "@/types";

export const FACILITY_TYPE_LABELS: Record<FacilityType, string> = {
  pool: "Basen",
  orlik: "Orlik",
  gym: "Sala gimnastyczna",
};

export const FACILITY_TYPE_ACCENT: Record<FacilityType, string> = {
  orlik: "bg-emerald-900/10 text-emerald-950 border-emerald-900/15",
  pool: "bg-sky-900/10 text-sky-950 border-sky-900/15",
  gym: "bg-amber-900/10 text-amber-950 border-amber-900/15",
};

export const FACILITY_STATE_LABELS: Record<FacilityState, string> = {
  free: "Wolny",
  booked: "Zajęte",
  school_hours: "Godziny szkolne",
  closed: "Zamknięte",
};

export const SLOT_STATE_LABELS: Record<FacilityState, string> = {
  free: "Wolny",
  booked: "Zajęte",
  school_hours: "Godziny szkolne",
  closed: "Zamknięte",
};

export const FACILITY_STATE_BADGE_CLASSES: Record<FacilityState, string> = {
  free: "bg-emerald-100 text-emerald-900 border-emerald-200",
  booked: "bg-amber-100 text-amber-900 border-amber-200",
  school_hours: "bg-sky-100 text-sky-900 border-sky-200",
  closed: "bg-stone-200 text-stone-700 border-stone-300",
};

export const RESERVATION_STATUS_LABELS: Record<ReservationStatus, string> = {
  pending: "Oczekuje na płatność",
  paid: "Opłacona",
  expired: "Wygasła",
  cancelled: "Anulowana",
};

export const RESERVATION_STATUS_BADGE_CLASSES: Record<ReservationStatus, string> = {
  pending: "bg-amber-100 text-amber-900 border-amber-200",
  paid: "bg-emerald-100 text-emerald-900 border-emerald-200",
  expired: "bg-rose-100 text-rose-900 border-rose-200",
  cancelled: "bg-stone-200 text-stone-700 border-stone-300",
};

export const CODE_STATUS_LABELS: Record<CodeStatus, string> = {
  active: "Aktywny",
  revoked: "Unieważniony",
  expired: "Wygasły",
};

export const CODE_STATUS_BADGE_CLASSES: Record<CodeStatus, string> = {
  active: "bg-emerald-100 text-emerald-900 border-emerald-300",
  revoked: "bg-rose-100 text-rose-900 border-rose-300",
  expired: "bg-stone-200 text-stone-800 border-stone-300",
};
