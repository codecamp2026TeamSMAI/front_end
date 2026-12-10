"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Lightweight resident top bar used until Person B's shared navigation
 * in `components/nav/` and `app/facilities/layout.tsx` / `app/reservations/layout.tsx` is merged.
 */
export function ResidentHeader() {
  const pathname = usePathname();
  const isFacilities = pathname.startsWith("/facilities");
  const isReservations = pathname.startsWith("/reservations");

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
        <Link
          href="/facilities"
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-display text-sm font-bold tracking-tight text-ink sm:text-base"
          aria-label="Sport po dzwonku — lista obiektów"
        >
          <span
            className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-lime text-sm font-bold text-ink sm:h-8 sm:w-8 sm:text-base"
            aria-hidden="true"
          >
            S
          </span>
          <span>
            sport<span className="font-normal text-muted"> po dzwonku</span>
          </span>
        </Link>

        <nav className="flex items-center gap-1" aria-label="Nawigacja mieszkańca">
          <Link
            href="/facilities"
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              isFacilities
                ? "bg-ink text-white"
                : "text-muted hover:bg-forest-soft hover:text-ink"
            }`}
          >
            Obiekty
          </Link>
          <Link
            href="/reservations"
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              isReservations
                ? "bg-ink text-white"
                : "text-muted hover:bg-forest-soft hover:text-ink"
            }`}
          >
            Rezerwacje
          </Link>
        </nav>
      </div>
    </header>
  );
}
