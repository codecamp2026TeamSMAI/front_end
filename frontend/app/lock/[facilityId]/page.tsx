"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { FACILITY_TYPE_LABELS } from "@/components/resident/labels";
import { ApiError, apiFetch } from "@/lib/api/client";
import type { Facility, LockOpenRequest, LockOpenResponse } from "@/types";

const RESET_DELAY_MS = 5_000;

type LockScreenState =
  | { kind: "idle" }
  | { kind: "granted"; reason: string }
  | { kind: "denied"; reason: string }
  | { kind: "rate_limited"; reason: string };

export default function LockSimulatorPage() {
  const params = useParams<{ facilityId: string }>();
  const facilityId = Number(params.facilityId);

  const [facility, setFacility] = useState<Facility | null>(null);
  const [facilityLoading, setFacilityLoading] = useState(true);
  const [facilityLoadError, setFacilityLoadError] = useState<string | null>(null);

  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [screen, setScreen] = useState<LockScreenState>({ kind: "idle" });
  const [resetSecondsLeft, setResetSecondsLeft] = useState(5);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const loadFacility = useCallback(async () => {
    if (!Number.isFinite(facilityId)) {
      setFacilityLoadError("Nieprawidłowy identyfikator zamka.");
      setFacilityLoading(false);
      return;
    }

    setFacilityLoading(true);
    setFacilityLoadError(null);
    try {
      const data = await apiFetch<Facility>(`/api/facilities/${facilityId}/`);
      setFacility(data);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.detail
          : "Nie udało się pobrać nazwy obiektu.";
      setFacilityLoadError(message);
    } finally {
      setFacilityLoading(false);
    }
  }, [facilityId]);

  useEffect(() => {
    void loadFacility();
  }, [loadFacility]);

  const resetScreen = useCallback(() => {
    setScreen({ kind: "idle" });
    setCode("");
    setFormError(null);
    setResetSecondsLeft(5);
    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  }, []);

  // Automatically reset full-screen granted / denied / 429 states after ~5 seconds.
  useEffect(() => {
    if (screen.kind === "idle") {
      return;
    }

    const startedAt = Date.now();
    setResetSecondsLeft(Math.ceil(RESET_DELAY_MS / 1000));

    const countdownInterval = window.setInterval(() => {
      const remaining = Math.max(0, RESET_DELAY_MS - (Date.now() - startedAt));
      setResetSecondsLeft(Math.ceil(remaining / 1000));
    }, 250);

    const resetTimer = window.setTimeout(() => {
      resetScreen();
    }, RESET_DELAY_MS);

    return () => {
      window.clearInterval(countdownInterval);
      window.clearTimeout(resetTimer);
    };
  }, [resetScreen, screen]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !Number.isFinite(facilityId)) {
      return;
    }

    const trimmed = code.trim();
    if (!trimmed) {
      setFormError("Wpisz kod dostępu z biletu.");
      return;
    }

    setSubmitting(true);
    setFormError(null);

    const payload: LockOpenRequest = { code: trimmed };

    try {
      const response = await apiFetch<LockOpenResponse>(
        `/api/locks/${facilityId}/open/`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
      );

      if (response.result === "granted") {
        setScreen({
          kind: "granted",
          reason: response.reason || "Dostęp przyznany. Drzwi odblokowane.",
        });
      } else {
        setScreen({
          kind: "denied",
          reason: response.reason || "Nieprawidłowy kod dostępu.",
        });
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        setScreen({
          kind: "rate_limited",
          reason: "Zbyt wiele prób, spróbuj później",
        });
      } else {
        const message =
          err instanceof ApiError
            ? err.detail
            : "Błąd połączenia z zamkiem. Spróbuj ponownie.";
        setFormError(message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  // Full-screen GRANTED state
  if (screen.kind === "granted") {
    return (
      <main
        className="flex min-h-dvh flex-col items-center justify-center bg-emerald-600 px-6 py-10 text-center text-white"
        role="status"
        aria-live="assertive"
      >
        <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white/80 bg-white/15 text-5xl font-bold">
          ✓
        </div>
        <h1 className="mt-6 font-display text-5xl font-extrabold tracking-tight sm:text-6xl">
          OTWARTE
        </h1>
        <p className="mt-4 max-w-md text-lg font-medium text-emerald-50">
          {screen.reason}
        </p>
        {facility && (
          <p className="mt-2 text-sm font-semibold text-emerald-100/90">
            {facility.name}
          </p>
        )}

        <p className="mt-10 text-xs font-semibold uppercase tracking-widest text-emerald-100/80">
          Powrót za {resetSecondsLeft} s
        </p>
        <button
          type="button"
          onClick={resetScreen}
          className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl border border-white/40 bg-white/15 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-white/25"
        >
          Zamknij teraz
        </button>
      </main>
    );
  }

  // Full-screen DENIED or RATE-LIMITED (429) state
  if (screen.kind === "denied" || screen.kind === "rate_limited") {
    const isRateLimited = screen.kind === "rate_limited";
    return (
      <main
        className="flex min-h-dvh flex-col items-center justify-center bg-rose-600 px-6 py-10 text-center text-white"
        role="alert"
        aria-live="assertive"
      >
        <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white/80 bg-white/15 text-5xl font-bold">
          ✕
        </div>
        <h1 className="mt-6 font-display text-5xl font-extrabold tracking-tight sm:text-6xl">
          ODMOWA
        </h1>
        <p className="mt-4 max-w-md text-lg font-semibold text-rose-50">
          {isRateLimited ? "Zbyt wiele prób, spróbuj później" : screen.reason}
        </p>
        {facility && (
          <p className="mt-2 text-sm font-medium text-rose-100/90">
            {facility.name}
          </p>
        )}

        <p className="mt-10 text-xs font-semibold uppercase tracking-widest text-rose-100/80">
          Powrót za {resetSecondsLeft} s
        </p>
        <button
          type="button"
          onClick={resetScreen}
          className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl border border-white/40 bg-white/15 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-white/25"
        >
          Wpisz inny kod
        </button>
      </main>
    );
  }

  // Idle public terminal screen
  return (
    <main className="flex min-h-dvh flex-col justify-between bg-ink px-4 py-6 text-white">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <span className="inline-flex items-center gap-2 font-display text-sm font-bold tracking-tight text-white">
          <span
            className="grid h-7 w-7 place-items-center rounded-md bg-lime text-sm font-extrabold text-ink"
            aria-hidden="true"
          >
            S
          </span>
          Symulator zamka
        </span>
        <Link
          href={Number.isFinite(facilityId) ? `/facilities/${facilityId}` : "/facilities"}
          className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/80 transition hover:border-white/40 hover:text-white"
        >
          Wróć do obiektu
        </Link>
      </div>

      <div className="mx-auto my-8 w-full max-w-md">
        <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-6 shadow-xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lime">
            Wejście bezobsługowe • Dostęp publiczny
          </p>

          {facilityLoading ? (
            <div className="mt-3 h-7 w-3/4 animate-pulse rounded-md bg-white/15" />
          ) : (
            <>
              <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-white">
                {facility ? facility.name : `Zamek obiektu #${params.facilityId}`}
              </h1>
              {facility && (
                <p className="mt-1 text-xs text-white/70">
                  {FACILITY_TYPE_LABELS[facility.type]} · {facility.address}
                </p>
              )}
              {facilityLoadError && !facility && (
                <p className="mt-1 text-xs text-amber-300">
                  {facilityLoadError} (Zamek nadal akceptuje kody dostępu.)
                </p>
              )}
            </>
          )}

          <form onSubmit={(event) => void handleSubmit(event)} className="mt-6 space-y-4">
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-wider text-white/80">
                Kod dostępu z biletu
              </span>
              <input
                ref={inputRef}
                type="text"
                inputMode="text"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="np. SPD-4821"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.toUpperCase());
                  if (formError) setFormError(null);
                }}
                className="mt-2 block min-h-16 w-full rounded-xl border-2 border-white/25 bg-black/40 px-4 text-center font-mono text-2xl font-bold tracking-[0.18em] text-white placeholder:text-white/30 focus:border-lime focus:outline-none"
              />
            </label>

            {formError && (
              <div
                className="rounded-xl border border-rose-400/50 bg-rose-500/20 px-4 py-3 text-sm font-medium text-rose-100"
                role="alert"
              >
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !Number.isFinite(facilityId)}
              className="inline-flex min-h-14 w-full items-center justify-center rounded-xl bg-lime px-6 py-3.5 font-display text-lg font-extrabold text-ink transition hover:brightness-95 active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
            >
              {submitting ? "Sprawdzam kod..." : "Otwórz"}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-white/60">
            Wpisz kod z biletu QR lub zeskanuj jego zawartość, aby odblokować wejście.
          </p>
        </div>
      </div>

      <footer className="mx-auto w-full max-w-md text-center text-[11px] text-white/45">
        Sport po dzwonku · Terminal zamka #{params.facilityId}
      </footer>
    </main>
  );
}
