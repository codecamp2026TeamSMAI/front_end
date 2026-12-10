"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FacilityCard } from "@/components/resident/FacilityCard";
import { FACILITY_TYPE_LABELS } from "@/components/resident/labels";
import { ResidentHeader } from "@/components/resident/ResidentHeader";
import {
  ResidentEmpty,
  ResidentError,
  ResidentLoading,
} from "@/components/resident/StateFeedback";
import { ApiError, apiFetch } from "@/lib/api/client";
import type { Facility, FacilityType } from "@/types";

const FacilityMap = dynamic(() => import("@/components/resident/FacilityMap"), {
  ssr: false,
  loading: () => <ResidentLoading label="Wczytuję mapę obiektów..." />,
});

type TypeFilter = "all" | FacilityType;
type ViewMode = "list" | "map";

const FILTER_OPTIONS: { value: TypeFilter; label: string }[] = [
  { value: "all", label: "Wszystkie" },
  { value: "orlik", label: FACILITY_TYPE_LABELS.orlik },
  { value: "pool", label: FACILITY_TYPE_LABELS.pool },
  { value: "gym", label: FACILITY_TYPE_LABELS.gym },
];

export default function FacilitiesPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("list");

  const loadFacilities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Facility[]>("/api/facilities/");
      setFacilities(data);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.detail
          : "Nie udało się pobrać listy obiektów. Spróbuj ponownie.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFacilities();
  }, [loadFacilities]);

  const filteredFacilities = useMemo(() => {
    if (typeFilter === "all") {
      return facilities;
    }
    return facilities.filter((facility) => facility.type === typeFilter);
  }, [facilities, typeFilter]);

  return (
    <div className="min-h-dvh bg-paper pb-12">
      <ResidentHeader />

      <main className="mx-auto max-w-3xl px-4 pt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
              Lublin • Obiekty szkolne po lekcjach
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Wybierz obiekt sportowy
            </h1>
            <p className="text-sm text-muted">
              Dotknij obiektu, aby zobaczyć wolne godziny i zarezerwować termin.
            </p>
          </div>

          {/* Lista / Mapa view toggle */}
          <div
            className="inline-flex rounded-xl border border-line bg-surface p-1"
            role="group"
            aria-label="Tryb widoku obiektów"
          >
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-pressed={viewMode === "list"}
              className={`min-h-9 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                viewMode === "list"
                  ? "bg-ink text-white shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              Lista
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              aria-pressed={viewMode === "map"}
              className={`min-h-9 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                viewMode === "map"
                  ? "bg-ink text-white shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              Mapa
            </button>
          </div>
        </div>

        <div
          className="mt-5 flex gap-2 overflow-x-auto pb-1"
          role="group"
          aria-label="Filtruj według typu obiektu"
        >
          {FILTER_OPTIONS.map((option) => {
            const selected = typeFilter === option.value;
            const count =
              option.value === "all"
                ? facilities.length
                : facilities.filter((f) => f.type === option.value).length;

            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setTypeFilter(option.value)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                  selected
                    ? "border-ink bg-ink text-white"
                    : "border-line bg-surface text-ink hover:border-ink/40"
                }`}
              >
                <span>{option.label}</span>
                {!loading && !error && (
                  <span
                    className={`tabular-nums ${selected ? "text-lime" : "text-muted"}`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <section
          className="mt-5"
          aria-label={viewMode === "map" ? "Mapa obiektów sportowych" : "Lista obiektów sportowych"}
        >
          {loading && <ResidentLoading label="Wczytuję listę obiektów w Lublinie..." />}

          {!loading && error && (
            <ResidentError message={error} onRetry={() => void loadFacilities()} />
          )}

          {!loading && !error && filteredFacilities.length === 0 && (
            <ResidentEmpty
              title="Brak obiektów spełniających kryteria"
              description="Zmień wybrany filtr, aby zobaczyć pozostałe obiekty w Lublinie."
              action={
                typeFilter !== "all" ? (
                  <button
                    type="button"
                    onClick={() => setTypeFilter("all")}
                    className="inline-flex min-h-10 items-center justify-center rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-forest"
                  >
                    Pokaż wszystkie obiekty
                  </button>
                ) : undefined
              }
            />
          )}

          {!loading && !error && filteredFacilities.length > 0 && viewMode === "list" && (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {filteredFacilities.map((facility) => (
                <FacilityCard key={facility.id} facility={facility} />
              ))}
            </div>
          )}

          {!loading && !error && filteredFacilities.length > 0 && viewMode === "map" && (
            <FacilityMap facilities={filteredFacilities} />
          )}
        </section>
      </main>
    </div>
  );
}
