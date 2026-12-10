"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { useCallback, useEffect, useState } from "react";
import {
  CODE_STATUS_BADGE_CLASSES,
  CODE_STATUS_LABELS,
} from "@/components/resident/labels";
import { ResidentHeader } from "@/components/resident/ResidentHeader";
import { ResidentError, ResidentLoading } from "@/components/resident/StateFeedback";
import { ApiError, apiFetch } from "@/lib/api/client";
import {
  formatCountdown,
  formatDateLong,
  formatTimeRange,
} from "@/lib/format/time";
import type { Facility, Reservation, Ticket } from "@/types";

export default function ReservationTicketPage() {
  const params = useParams<{ id: string }>();
  const reservationId = Number(params.id);

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [facility, setFacility] = useState<Facility | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const loadTicket = useCallback(async () => {
    if (!Number.isFinite(reservationId)) {
      setError("Nieprawidłowy numer rezerwacji.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [ticketData, reservationData] = await Promise.all([
        apiFetch<Ticket>(`/api/reservations/${reservationId}/ticket/`),
        apiFetch<Reservation>(`/api/reservations/${reservationId}/`).catch(() => null),
      ]);

      setTicket(ticketData);
      setReservation(reservationData);
      setNowMs(Date.now());

      if (reservationData) {
        try {
          const fac = await apiFetch<Facility>(
            `/api/facilities/${reservationData.facility}/`,
          );
          setFacility(fac);
        } catch {
          // Facility info is helpful context but not required to render the ticket.
        }
      }
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.detail
          : "Nie udało się pobrać biletu wstępu. Spróbuj ponownie.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [reservationId]);

  useEffect(() => {
    void loadTicket();
  }, [loadTicket]);

  useEffect(() => {
    if (!ticket) {
      return;
    }
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1_000);
    return () => window.clearInterval(timer);
  }, [ticket]);

  async function handleCopyCode() {
    if (!ticket) return;
    try {
      await navigator.clipboard.writeText(ticket.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2_000);
    } catch {
      // Ignore clipboard permission errors.
    }
  }

  let countdownLabel = "";
  let countdownValue = "";
  if (ticket) {
    const validFromMs = new Date(ticket.valid_from).getTime();
    const validUntilMs = new Date(ticket.valid_until).getTime();

    if (nowMs < validFromMs) {
      countdownLabel = "Do rozpoczęcia wejścia";
      countdownValue = formatCountdown(validFromMs - nowMs);
    } else if (nowMs < validUntilMs) {
      countdownLabel = "Wejście aktywne — do końca";
      countdownValue = formatCountdown(validUntilMs - nowMs);
    } else {
      countdownLabel = "Okno ważności";
      countdownValue = "Zakończone";
    }
  }

  return (
    <div className="min-h-dvh bg-paper pb-12">
      <ResidentHeader />

      <main className="mx-auto max-w-md px-4 pt-6">
        <Link
          href="/reservations"
          className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-ink"
        >
          <span aria-hidden="true">←</span>
          Moje rezerwacje
        </Link>

        {loading && (
          <div className="mt-4">
            <ResidentLoading label="Pobieram Twój bilet z kodem QR..." />
          </div>
        )}

        {!loading && error && (
          <div className="mt-4">
            <ResidentError message={error} onRetry={() => void loadTicket()} />
          </div>
        )}

        {!loading && !error && ticket && (
          <article className="mt-4 overflow-hidden rounded-2xl border-2 border-ink bg-white text-black shadow-md">
            {/* High-contrast white header */}
            <div className="border-b border-neutral-200 px-5 py-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-600">
                  Bilet wstępu
                </p>
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-bold ${CODE_STATUS_BADGE_CLASSES[ticket.status]}`}
                >
                  {CODE_STATUS_LABELS[ticket.status]}
                </span>
              </div>

              <h1 className="mt-2 font-display text-xl font-bold leading-snug text-black">
                {facility
                  ? facility.name
                  : reservation
                    ? `Obiekt #${reservation.facility}`
                    : `Rezerwacja #${reservationId}`}
              </h1>
              {facility && (
                <p className="mt-0.5 text-xs text-neutral-600">{facility.address}</p>
              )}
            </div>

            {/* Large QR + Monospace code on pure white */}
            <div className="flex flex-col items-center bg-white px-6 py-6 text-center">
              <div className="rounded-xl border border-neutral-200 bg-white p-3">
                <QRCodeSVG
                  value={ticket.qr_payload}
                  size={224}
                  bgColor="#ffffff"
                  fgColor="#000000"
                  level="M"
                  includeMargin
                  title={`Kod QR biletu ${ticket.code}`}
                />
              </div>

              <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-600">
                Kod do wpisania na zamku
              </p>
              <p
                className="mt-1 select-all font-mono text-3xl font-extrabold tracking-[0.18em] text-black sm:text-4xl"
                data-testid="ticket-code"
              >
                {ticket.code}
              </p>

              <button
                type="button"
                onClick={() => void handleCopyCode()}
                className="mt-3 inline-flex min-h-9 items-center justify-center rounded-lg border border-neutral-300 bg-neutral-50 px-3.5 py-1.5 text-xs font-semibold text-black transition hover:bg-neutral-100"
              >
                {copied ? "Skopiowano kod" : "Kopiuj kod"}
              </button>
            </div>

            {/* Validity window & countdown */}
            <div className="grid grid-cols-2 divide-x divide-neutral-200 border-t border-neutral-200 bg-neutral-50">
              <div className="px-4 py-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
                  Ważny w dniu
                </p>
                <p className="mt-1 text-xs font-bold text-black">
                  {formatDateLong(ticket.valid_from)}
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-black">
                  {formatTimeRange(ticket.valid_from, ticket.valid_until)}
                </p>
              </div>
              <div className="px-4 py-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
                  {countdownLabel}
                </p>
                <p className="mt-1 font-mono text-xl font-extrabold tabular-nums text-black">
                  {countdownValue}
                </p>
              </div>
            </div>

            {/* Action to test the lock simulator directly (great for S1 demo) */}
            {reservation && (
              <div className="border-t border-neutral-200 bg-white px-5 py-4">
                <Link
                  href={`/lock/${reservation.facility}`}
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-black px-4 py-3 text-sm font-bold text-white transition hover:bg-neutral-800"
                >
                  Otwórz symulator zamka →
                </Link>
              </div>
            )}
          </article>
        )}
      </main>
    </div>
  );
}
