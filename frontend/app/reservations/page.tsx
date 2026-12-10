"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  RESERVATION_STATUS_BADGE_CLASSES,
  RESERVATION_STATUS_LABELS,
} from "@/components/resident/labels";
import { ResidentHeader } from "@/components/resident/ResidentHeader";
import {
  ResidentEmpty,
  ResidentError,
  ResidentLoading,
} from "@/components/resident/StateFeedback";
import { ApiError, apiFetch } from "@/lib/api/client";
import {
  formatCountdown,
  formatDateLong,
  formatPricePln,
  formatTimeRange,
} from "@/lib/format/time";
import type { Facility, Reservation } from "@/types";

export default function ReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [facilitiesById, setFacilitiesById] = useState<Record<number, Facility>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [confirmCancelId, setConfirmCancelId] = useState<number | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setActionError(null);
    try {
      const [mine, facilities] = await Promise.all([
        apiFetch<Reservation[]>("/api/reservations/mine/"),
        apiFetch<Facility[]>("/api/facilities/").catch(() => [] as Facility[]),
      ]);

      const map: Record<number, Facility> = {};
      for (const facility of facilities) {
        map[facility.id] = facility;
      }

      setReservations(mine);
      setFacilitiesById(map);
      setNowMs(Date.now());
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.detail
          : "Nie udało się pobrać listy Twoich rezerwacji.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Keep pending hold timers ticking cleanly while viewing the list.
  const hasPending = reservations.some((r) => r.status === "pending");
  useEffect(() => {
    if (!hasPending) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1_000);
    return () => window.clearInterval(timer);
  }, [hasPending]);

  async function handleConfirmCancel(id: number) {
    setCancellingId(id);
    setActionError(null);
    try {
      await apiFetch<void>(`/api/reservations/${id}/`, { method: "DELETE" });
      setConfirmCancelId(null);
      await loadData();
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.detail
          : "Nie udało się anulować rezerwacji. Spróbuj ponownie.";
      setActionError(message);
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="min-h-dvh bg-paper pb-12">
      <ResidentHeader />

      <main className="mx-auto max-w-3xl px-4 pt-6">
        <div className="flex flex-col gap-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
            Panel mieszkańca
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Moje rezerwacje
          </h1>
          <p className="text-sm text-muted">
            Sprawdź aktywne bilety QR, dokończ płatność lub anuluj rezerwację.
          </p>
        </div>

        {actionError && (
          <div
            className="mt-4 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-950"
            role="alert"
          >
            {actionError}
          </div>
        )}

        <section className="mt-5" aria-label="Lista rezerwacji">
          {loading && <ResidentLoading label="Wczytuję Twoje rezerwacje..." />}

          {!loading && error && (
            <ResidentError message={error} onRetry={() => void loadData()} />
          )}

          {!loading && !error && reservations.length === 0 && (
            <ResidentEmpty
              title="Nie masz jeszcze żadnych rezerwacji"
              description="Wybierz obiekt sportowy w Lublinie i zarezerwuj swój pierwszy termin."
              action={
                <Link
                  href="/facilities"
                  className="inline-flex min-h-11 items-center justify-center rounded-xl bg-ink px-5 py-2.5 text-sm font-bold text-white transition hover:bg-forest"
                >
                  Przeglądaj obiekty
                </Link>
              }
            />
          )}

          {!loading && !error && reservations.length > 0 && (
            <div className="space-y-3">
              {reservations.map((reservation) => {
                const facility = facilitiesById[reservation.facility];
                const canCancel =
                  reservation.status === "pending" || reservation.status === "paid";
                const isConfirming = confirmCancelId === reservation.id;
                const isCancelling = cancellingId === reservation.id;
                const remainingMs =
                  reservation.status === "pending"
                    ? Math.max(0, new Date(reservation.expires_at).getTime() - nowMs)
                    : 0;

                return (
                  <article
                    key={reservation.id}
                    className="rounded-xl border border-line bg-surface p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="font-display text-base font-bold text-ink">
                          {facility
                            ? facility.name
                            : `Obiekt #${reservation.facility}`}
                        </h2>
                        {facility && (
                          <p className="text-xs text-muted">{facility.address}</p>
                        )}
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${RESERVATION_STATUS_BADGE_CLASSES[reservation.status]}`}
                      >
                        {RESERVATION_STATUS_LABELS[reservation.status]}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <p className="text-ink">
                        <span className="font-medium">
                          {formatDateLong(reservation.start)}
                        </span>{" "}
                        ·{" "}
                        <span className="font-bold tabular-nums">
                          {formatTimeRange(reservation.start, reservation.end)}
                        </span>
                      </p>
                      <p className="font-bold tabular-nums text-ink">
                        {formatPricePln(reservation.price)}
                      </p>
                    </div>

                    {reservation.status === "pending" && (
                      <p className="mt-2 text-xs font-medium text-amber-800">
                        {remainingMs > 0
                          ? `Pozostały czas na płatność: ${formatCountdown(remainingMs)}`
                          : "Czas na płatność minął — sprawdź status."}
                      </p>
                    )}

                    {/* Action row */}
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                      {reservation.status === "paid" && (
                        <Link
                          href={`/reservations/${reservation.id}/ticket`}
                          className="inline-flex min-h-10 items-center justify-center rounded-lg bg-ink px-4 py-2 text-xs font-bold text-white transition hover:bg-forest"
                        >
                          Pokaż bilet QR →
                        </Link>
                      )}

                      {reservation.status === "pending" && (
                        <Link
                          href={`/reservations/${reservation.id}/pay`}
                          className="inline-flex min-h-10 items-center justify-center rounded-lg bg-ink px-4 py-2 text-xs font-bold text-white transition hover:bg-forest"
                        >
                          Przejdź do płatności →
                        </Link>
                      )}

                      {(reservation.status === "expired" ||
                        reservation.status === "cancelled") && (
                        <Link
                          href={`/facilities/${reservation.facility}`}
                          className="inline-flex min-h-10 items-center justify-center rounded-lg border border-line bg-paper px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-ink/40"
                        >
                          Zarezerwuj ponownie
                        </Link>
                      )}

                      {canCancel && !isConfirming && (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(reservation.id)}
                          className="ml-auto inline-flex min-h-10 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-800 transition hover:bg-rose-100"
                        >
                          Anuluj
                        </button>
                      )}
                    </div>

                    {/* Inline cancellation confirmation */}
                    {isConfirming && (
                      <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3">
                        <p className="text-xs font-semibold text-rose-950">
                          Czy na pewno chcesz anulować tę rezerwację?
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() => void handleConfirmCancel(reservation.id)}
                            className="inline-flex min-h-9 items-center justify-center rounded-lg bg-rose-700 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-rose-800 disabled:opacity-60"
                          >
                            {isCancelling ? "Anuluję..." : "Tak, anuluj rezerwację"}
                          </button>
                          <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() => setConfirmCancelId(null)}
                            className="inline-flex min-h-9 items-center justify-center rounded-lg border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-paper"
                          >
                            Nie, zostaw
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
