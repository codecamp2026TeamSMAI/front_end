"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FACILITY_TYPE_LABELS,
  RESERVATION_STATUS_BADGE_CLASSES,
  RESERVATION_STATUS_LABELS,
} from "@/components/resident/labels";
import { ResidentHeader } from "@/components/resident/ResidentHeader";
import { ResidentError, ResidentLoading } from "@/components/resident/StateFeedback";
import { ApiError, apiFetch } from "@/lib/api/client";
import {
  formatCountdown,
  formatDateLong,
  formatPricePln,
  formatTimeRange,
} from "@/lib/format/time";
import type { Facility, PayReservationResponse, Reservation } from "@/types";

export default function ReservationPayPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const reservationId = Number(params.id);

  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [facility, setFacility] = useState<Facility | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const expiryRefetchedRef = useRef(false);

  const loadReservation = useCallback(
    async (showLoader = true) => {
      if (!Number.isFinite(reservationId)) {
        setError("Nieprawidłowy numer rezerwacji.");
        setLoading(false);
        return;
      }

      if (showLoader) {
        setLoading(true);
      }
      setError(null);

      try {
        const res = await apiFetch<Reservation>(`/api/reservations/${reservationId}/`);

        if (res.status === "paid") {
          router.replace(`/reservations/${res.id}/ticket`);
          return;
        }

        setReservation(res);
        setNowMs(Date.now());

        try {
          const fac = await apiFetch<Facility>(`/api/facilities/${res.facility}/`);
          setFacility(fac);
        } catch {
          // Facility details are supplementary; keep payment screen usable even if this fails.
        }
      } catch (err) {
        const message =
          err instanceof ApiError
            ? err.detail
            : "Nie udało się wczytać danych rezerwacji. Spróbuj ponownie.";
        setError(message);
      } finally {
        if (showLoader) {
          setLoading(false);
        }
      }
    },
    [reservationId, router],
  );

  useEffect(() => {
    expiryRefetchedRef.current = false;
    void loadReservation(true);
  }, [loadReservation]);

  // Live countdown ticker driven strictly by server's `expires_at`.
  const expiresAtMs = reservation ? new Date(reservation.expires_at).getTime() : null;
  const remainingMs = expiresAtMs !== null ? Math.max(0, expiresAtMs - nowMs) : 0;

  useEffect(() => {
    if (!reservation || reservation.status !== "pending" || expiresAtMs === null) {
      return;
    }

    const tick = () => {
      const current = Date.now();
      setNowMs(current);

      if (current >= expiresAtMs && !expiryRefetchedRef.current) {
        expiryRefetchedRef.current = true;
        void loadReservation(false);
      }
    };

    tick();
    const timer = window.setInterval(tick, 500);
    return () => window.clearInterval(timer);
  }, [expiresAtMs, loadReservation, reservation]);

  async function handlePay() {
    if (!reservation || paying) {
      return;
    }

    setPaying(true);
    setPayError(null);

    try {
      await apiFetch<PayReservationResponse>(`/api/reservations/${reservation.id}/pay/`, {
        method: "POST",
      });
      router.replace(`/reservations/${reservation.id}/ticket`);
    } catch (err) {
      const fallbackMessage =
        err instanceof ApiError
          ? err.detail
          : "Nie udało się potwierdzić płatności. Sprawdź status rezerwacji.";

      // Refetch reservation immediately so server-side expiry transitions cleanly to S2 view.
      try {
        const updated = await apiFetch<Reservation>(`/api/reservations/${reservation.id}/`);
        if (updated.status === "paid") {
          router.replace(`/reservations/${updated.id}/ticket`);
          return;
        }
        setReservation(updated);
        if (updated.status !== "expired") {
          setPayError(fallbackMessage);
        }
      } catch {
        setPayError(fallbackMessage);
      }
    } finally {
      setPaying(false);
    }
  }

  const isUrgent = reservation?.status === "pending" && remainingMs > 0 && remainingMs <= 15_000;

  return (
    <div className="min-h-dvh bg-paper pb-12">
      <ResidentHeader />

      <main className="mx-auto max-w-xl px-4 pt-6">
        <Link
          href={reservation ? `/facilities/${reservation.facility}` : "/facilities"}
          className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-ink"
        >
          <span aria-hidden="true">←</span>
          Wróć do obiektu
        </Link>

        {loading && (
          <div className="mt-4">
            <ResidentLoading label="Wczytuję szczegóły płatności..." />
          </div>
        )}

        {!loading && error && (
          <div className="mt-4">
            <ResidentError message={error} onRetry={() => void loadReservation(true)} />
          </div>
        )}

        {!loading && !error && reservation && reservation.status === "expired" && (
          <section
            className="mt-4 rounded-2xl border border-rose-200 bg-surface p-6 text-center shadow-sm"
            role="status"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-xl font-bold text-rose-800">
              !
            </div>
            <h1 className="mt-4 font-display text-xl font-bold tracking-tight text-ink">
              Rezerwacja wygasła, termin wrócił do puli
            </h1>
            <p className="mt-2 text-sm text-muted">
              Czas na opłacenie rezerwacji minął. Wybrany termin jest znów dostępny dla
              innych mieszkańców.
            </p>

            <div className="mt-5 rounded-xl border border-line bg-paper px-4 py-3 text-left text-xs text-muted">
              <p className="font-semibold text-ink">
                {facility ? facility.name : `Obiekt #${reservation.facility}`}
              </p>
              <p className="mt-0.5">
                {formatDateLong(reservation.start)} ·{" "}
                {formatTimeRange(reservation.start, reservation.end)}
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <Link
                href={`/facilities/${reservation.facility}`}
                className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-ink px-5 py-3 text-sm font-bold text-white transition hover:bg-forest"
              >
                Wybierz ponownie
              </Link>
              <Link
                href="/reservations"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-semibold text-ink transition hover:border-ink/40"
              >
                Przejdź do moich rezerwacji
              </Link>
            </div>
          </section>
        )}

        {!loading && !error && reservation && reservation.status === "cancelled" && (
          <section className="mt-4 rounded-2xl border border-line bg-surface p-6 text-center">
            <h1 className="font-display text-xl font-bold text-ink">
              Rezerwacja została anulowana
            </h1>
            <p className="mt-2 text-sm text-muted">
              Ta rezerwacja nie jest już aktywna i nie wymaga płatności.
            </p>
            <Link
              href={`/facilities/${reservation.facility}`}
              className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-ink px-5 py-2.5 text-sm font-bold text-white transition hover:bg-forest"
            >
              Wybierz nowy termin
            </Link>
          </section>
        )}

        {!loading && !error && reservation && reservation.status === "pending" && (
          <section className="mt-4 space-y-4">
            {/* Hold countdown banner */}
            <div
              className={`rounded-2xl border px-5 py-4 transition-colors ${
                isUrgent
                  ? "border-rose-300 bg-rose-50 text-rose-950"
                  : "border-amber-300 bg-amber-50 text-amber-950"
              }`}
              role="timer"
              aria-live="polite"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide opacity-80">
                    Czas na opłacenie rezerwacji
                  </p>
                  <p className="mt-0.5 text-xs opacity-80">
                    Po upływie czasu blokada zniknie automatycznie.
                  </p>
                </div>
                <span className="font-mono text-2xl font-bold tabular-nums">
                  {formatCountdown(remainingMs)}
                </span>
              </div>
            </div>

            {/* Summary card */}
            <div className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex items-center justify-between gap-2">
                <h1 className="font-display text-xl font-bold tracking-tight text-ink">
                  Podsumowanie płatności
                </h1>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${RESERVATION_STATUS_BADGE_CLASSES[reservation.status]}`}
                >
                  {RESERVATION_STATUS_LABELS[reservation.status]}
                </span>
              </div>

              <dl className="mt-5 divide-y divide-line text-sm">
                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="text-muted">Obiekt</dt>
                  <dd className="text-right font-semibold text-ink">
                    {facility ? facility.name : `Obiekt #${reservation.facility}`}
                    {facility && (
                      <span className="block text-xs font-normal text-muted">
                        {FACILITY_TYPE_LABELS[facility.type]} · {facility.address}
                      </span>
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-muted">Data</dt>
                  <dd className="font-semibold text-ink">
                    {formatDateLong(reservation.start)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-muted">Godziny</dt>
                  <dd className="font-semibold tabular-nums text-ink">
                    {formatTimeRange(reservation.start, reservation.end)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 pt-4">
                  <dt className="text-base font-semibold text-ink">Do zapłaty</dt>
                  <dd className="font-display text-2xl font-bold tabular-nums text-ink">
                    {formatPricePln(reservation.price)}
                  </dd>
                </div>
              </dl>

              {payError && (
                <div
                  className="mt-4 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-950"
                  role="alert"
                >
                  {payError}
                </div>
              )}

              <button
                type="button"
                disabled={paying || remainingMs === 0}
                onClick={() => void handlePay()}
                className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-ink px-5 py-3 text-base font-bold text-white transition hover:bg-forest disabled:cursor-not-allowed disabled:opacity-60"
              >
                {paying
                  ? "Przetwarzam płatność..."
                  : `Zapłać ${formatPricePln(reservation.price)}`}
              </button>

              <p className="mt-3 text-center text-xs text-muted">
                Płatność testowa — po potwierdzeniu od razu otrzymasz bilet z kodem QR.
              </p>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
