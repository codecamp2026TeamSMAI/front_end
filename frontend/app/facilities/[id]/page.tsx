"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FACILITY_STATE_BADGE_CLASSES,
  FACILITY_STATE_LABELS,
  FACILITY_TYPE_ACCENT,
  FACILITY_TYPE_LABELS,
  SLOT_STATE_LABELS,
} from "@/components/resident/labels";
import { ResidentHeader } from "@/components/resident/ResidentHeader";
import {
  ResidentEmpty,
  ResidentError,
  ResidentLoading,
} from "@/components/resident/StateFeedback";
import { ApiError, apiFetch } from "@/lib/api/client";
import {
  formatDateLong,
  formatPricePln,
  formatTimeRange,
  getTodayWarsawDate,
} from "@/lib/format/time";
import { usePolling } from "@/lib/hooks/usePolling";
import type {
  AvailabilitySlot,
  CreateReservationRequest,
  Facility,
  FacilityAvailability,
  Reservation,
} from "@/types";

const STATUS_POLL_INTERVAL_MS = 5_000;

function computeSlotPrice(slot: AvailabilitySlot, pricePerHour: number): number {
  const durationHours = Math.max(
    1,
    Math.round(
      (new Date(slot.end).getTime() - new Date(slot.start).getTime()) / (60 * 60 * 1000),
    ),
  );
  return durationHours * pricePerHour;
}

export default function FacilityDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const facilityId = Number(params.id);

  const [facility, setFacility] = useState<Facility | null>(null);
  const [facilityLoading, setFacilityLoading] = useState(true);
  const [facilityError, setFacilityError] = useState<string | null>(null);

  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayWarsawDate());
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(true);
  const [slotsError, setSlotsError] = useState<string | null>(null);

  const [selectedSlot, setSelectedSlot] = useState<AvailabilitySlot | null>(null);
  const [booking, setBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const hasLoadedFacilityRef = useRef(false);

  const fetchFacility = useCallback(
    async (showLoader: boolean) => {
      if (!Number.isFinite(facilityId)) {
        setFacilityError("Nieprawidłowy identyfikator obiektu.");
        setFacilityLoading(false);
        return;
      }
      if (showLoader) {
        setFacilityLoading(true);
      }
      try {
        const data = await apiFetch<Facility>(`/api/facilities/${facilityId}/`);
        setFacility(data);
        setFacilityError(null);
      } catch (err) {
        const message =
          err instanceof ApiError
            ? err.detail
            : "Nie udało się pobrać informacji o obiekcie.";
        setFacilityError(message);
      } finally {
        hasLoadedFacilityRef.current = true;
        if (showLoader) {
          setFacilityLoading(false);
        }
      }
    },
    [facilityId],
  );

  // Refresh facility info and status every ~5 seconds.
  usePolling(() => {
    return fetchFacility(!hasLoadedFacilityRef.current);
  }, STATUS_POLL_INTERVAL_MS);

  const fetchAvailability = useCallback(
    async (date: string) => {
      if (!Number.isFinite(facilityId)) {
        setSlotsLoading(false);
        return;
      }
      setSlotsLoading(true);
      setSlotsError(null);
      try {
        const data = await apiFetch<FacilityAvailability>(
          `/api/facilities/${facilityId}/availability/?date=${encodeURIComponent(date)}`,
        );
        setSlots(data.slots);
      } catch (err) {
        const message =
          err instanceof ApiError
            ? err.detail
            : "Nie udało się pobrać dostępnych terminów. Spróbuj ponownie.";
        setSlotsError(message);
        setSlots([]);
      } finally {
        setSlotsLoading(false);
      }
    },
    [facilityId],
  );

  useEffect(() => {
    setSelectedSlot(null);
    setBookingError(null);
    void fetchAvailability(selectedDate);
  }, [fetchAvailability, selectedDate]);

  async function handleReserve() {
    if (!facility || !selectedSlot || booking) {
      return;
    }

    setBooking(true);
    setBookingError(null);

    const payload: CreateReservationRequest = {
      facility: facility.id,
      start: selectedSlot.start,
      end: selectedSlot.end,
    };

    try {
      const reservation = await apiFetch<Reservation>("/api/reservations/", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      router.push(`/reservations/${reservation.id}/pay`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setBookingError("Ktoś właśnie zajął ten termin. Wybierz inny.");
        setSelectedSlot(null);
        await fetchAvailability(selectedDate);
      } else {
        const message =
          err instanceof ApiError
            ? err.detail
            : "Nie udało się utworzyć rezerwacji. Spróbuj ponownie.";
        setBookingError(message);
      }
    } finally {
      setBooking(false);
    }
  }

  return (
    <div className="min-h-dvh bg-paper pb-28">
      <ResidentHeader />

      <main className="mx-auto max-w-3xl px-4 pt-5">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/facilities"
            className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-ink"
          >
            <span aria-hidden="true">←</span>
            Wszystkie obiekty
          </Link>

          {facility && (
            <Link
              href={`/lock/${facility.id}`}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-ink/40"
            >
              Symulator zamka
            </Link>
          )}
        </div>

        {facilityLoading && (
          <div className="mt-4">
            <ResidentLoading label="Wczytuję szczegóły obiektu..." />
          </div>
        )}

        {!facilityLoading && facilityError && (
          <div className="mt-4">
            <ResidentError
              message={facilityError}
              onRetry={() => void fetchFacility(true)}
            />
          </div>
        )}

        {!facilityLoading && facility && (
          <>
            {/* Facility info header */}
            <section className="mt-4 rounded-xl border border-line bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${FACILITY_TYPE_ACCENT[facility.type]}`}
                >
                  {FACILITY_TYPE_LABELS[facility.type]}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${FACILITY_STATE_BADGE_CLASSES[facility.status]}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      facility.status === "free"
                        ? "bg-emerald-600"
                        : facility.status === "booked"
                          ? "bg-amber-600"
                          : facility.status === "school_hours"
                            ? "bg-sky-600"
                            : "bg-stone-500"
                    }`}
                    aria-hidden="true"
                  />
                  {FACILITY_STATE_LABELS[facility.status]}
                </span>
              </div>

              <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-ink">
                {facility.name}
              </h1>
              <p className="mt-1 text-sm text-muted">{facility.school_name}</p>
              <p className="mt-1.5 text-sm text-ink/90">{facility.address}</p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <div>
                  <span className="text-lg font-bold tabular-nums text-ink">
                    {formatPricePln(facility.price_per_hour)}
                  </span>
                  <span className="text-xs text-muted"> / godz.</span>
                </div>
                <p className="text-[11px] text-muted">Status odświeżany na żywo co 5 s</p>
              </div>
            </section>

            {/* Date picker & slots */}
            <section className="mt-6" aria-labelledby="slots-heading">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2
                    id="slots-heading"
                    className="font-display text-lg font-bold tracking-tight text-ink"
                  >
                    Wybierz termin
                  </h2>
                  <p className="text-xs text-muted">
                    Godziny wyświetlane w czasie lokalnym (Europe/Warsaw)
                  </p>
                </div>

                <label className="flex flex-col gap-1 text-xs font-semibold text-ink">
                  Data
                  <input
                    type="date"
                    value={selectedDate}
                    min={getTodayWarsawDate()}
                    onChange={(event) => setSelectedDate(event.target.value)}
                    className="min-h-11 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium text-ink focus:border-ink focus:outline-none"
                  />
                </label>
              </div>

              {bookingError && (
                <div
                  className="mt-4 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-950"
                  role="alert"
                >
                  {bookingError}
                </div>
              )}

              <div className="mt-4">
                {slotsLoading && <ResidentLoading label="Sprawdzam wolne godziny..." />}

                {!slotsLoading && slotsError && (
                  <ResidentError
                    message={slotsError}
                    onRetry={() => void fetchAvailability(selectedDate)}
                  />
                )}

                {!slotsLoading && !slotsError && slots.length === 0 && (
                  <ResidentEmpty
                    title="Brak terminów w wybranym dniu"
                    description="Wybierz inną datę, aby sprawdzić dostępność obiektu."
                  />
                )}

                {!slotsLoading && !slotsError && slots.length > 0 && (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {slots.map((slot) => {
                      const isFree = slot.state === "free";
                      const isSelected =
                        selectedSlot?.start === slot.start && selectedSlot?.end === slot.end;
                      const slotPrice = computeSlotPrice(slot, facility.price_per_hour);

                      return (
                        <button
                          key={`${slot.start}-${slot.end}`}
                          type="button"
                          disabled={!isFree}
                          onClick={() => {
                            if (!isFree) return;
                            setBookingError(null);
                            setSelectedSlot(slot);
                          }}
                          className={`flex min-h-[68px] flex-col items-start justify-between rounded-xl border px-4 py-3 text-left transition ${
                            isFree
                              ? isSelected
                                ? "border-ink bg-ink text-white shadow-sm ring-2 ring-lime"
                                : "border-line bg-surface text-ink hover:border-ink/50 active:scale-[0.99]"
                              : "cursor-not-allowed border-line/70 bg-stone-100/80 text-stone-500"
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="font-display text-base font-bold tabular-nums">
                              {formatTimeRange(slot.start, slot.end)}
                            </span>

                            {isFree ? (
                              <span
                                className={`text-xs font-semibold tabular-nums ${
                                  isSelected ? "text-lime" : "text-forest"
                                }`}
                              >
                                {formatPricePln(slotPrice)}
                              </span>
                            ) : (
                              <span className="rounded-md bg-stone-200/80 px-2 py-0.5 text-[11px] font-semibold text-stone-700">
                                {SLOT_STATE_LABELS[slot.state]}
                              </span>
                            )}
                          </div>

                          {slot.reason ? (
                            <span
                              className={`mt-1 text-xs ${
                                isSelected
                                  ? "text-white/80"
                                  : isFree
                                    ? "text-muted"
                                    : "text-stone-500"
                              }`}
                            >
                              {slot.reason}
                            </span>
                          ) : isFree ? (
                            <span
                              className={`mt-1 text-xs ${
                                isSelected ? "text-lime" : "text-emerald-700"
                              }`}
                            >
                              {isSelected ? "Wybrany termin" : "Wolny — dotknij, aby wybrać"}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </main>

      {/* Sticky mobile-first reservation summary bar */}
      {facility && selectedSlot && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 shadow-[0_-8px_24px_rgba(23,35,29,0.08)] backdrop-blur">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-muted">
                {formatDateLong(selectedSlot.start)}
              </p>
              <p className="font-display text-base font-bold tabular-nums text-ink">
                {formatTimeRange(selectedSlot.start, selectedSlot.end)} ·{" "}
                {formatPricePln(computeSlotPrice(selectedSlot, facility.price_per_hour))}
              </p>
            </div>

            <button
              type="button"
              disabled={booking}
              onClick={() => void handleReserve()}
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-ink px-5 py-2.5 text-sm font-bold text-white transition hover:bg-forest disabled:cursor-wait disabled:opacity-60"
            >
              {booking ? "Rezerwuję..." : "Zarezerwuj"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
