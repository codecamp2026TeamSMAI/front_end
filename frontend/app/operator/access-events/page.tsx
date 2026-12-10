"use client";

import { useCallback, useState } from "react";
import {
  Card,
  EmptyState,
  ErrorBox,
  FacilitySelect,
  PageSpinner,
  facilityName,
  getErrorMessage,
  useFacilities,
} from "@/components/ui";
import { apiFetch } from "@/lib/api/client";
import { formatDate, formatTime } from "@/lib/format/time";
import { usePolling } from "@/lib/hooks/usePolling";
import type { AccessEvent, Facility } from "@/types";

const POLL_MS = 5_000;

export default function OperatorAccessEventsPage() {
  const facilities = useFacilities();
  const [facility, setFacility] = useState<number | "">("");

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dziennik wejść</h1>
        <p className="mt-1 text-sm text-muted">Próby otwarcia zamków. Odświeża się co 5 sekund.</p>
      </div>
      <FacilitySelect
        id="filter-facility"
        facilities={facilities.data ?? []}
        value={facility}
        onChange={setFacility}
        allLabel="Wszystkie obiekty"
        className="max-w-sm"
      />
      {/* key: remount on filter change so polling restarts immediately with the new filter */}
      <AccessLog key={String(facility)} facility={facility} facilities={facilities.data} />
    </div>
  );
}

function AccessLog({
  facility,
  facilities,
}: {
  facility: number | "";
  facilities: Facility[] | null;
}) {
  const [events, setEvents] = useState<AccessEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const query = facility === "" ? "" : `?facility=${facility}`;
      const result = await apiFetch<AccessEvent[]>(`/api/operator/access-events/${query}`);
      setEvents(result);
      setError(null);
      setUpdatedAt(new Date().toISOString());
    } catch (err) {
      setError(getErrorMessage(err, "Nie udało się pobrać dziennika wejść."));
    }
  }, [facility]);

  usePolling(load, POLL_MS);

  if (events === null) {
    return error ? (
      <ErrorBox message={error} onRetry={() => void load()} />
    ) : (
      <PageSpinner label="Ładowanie dziennika…" />
    );
  }

  const sorted = [...events].sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>{sorted.length} zdarzeń</span>
        {updatedAt && <span>Ostatnia aktualizacja: {formatTime(updatedAt)}</span>}
      </div>
      {error && (
        <p role="alert" className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {error} Pokazuję ostatnie pobrane dane.
        </p>
      )}
      {sorted.length === 0 ? (
        <EmptyState text="Brak zdarzeń w dzienniku." />
      ) : (
        <div className="-mx-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5">
          <table className="w-full min-w-[38rem] text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th className="py-2 pr-3 font-semibold">Czas</th>
                <th className="py-2 pr-3 font-semibold">Obiekt</th>
                <th className="py-2 pr-3 font-semibold">Wpisany kod</th>
                <th className="py-2 pr-3 font-semibold">Wynik</th>
                <th className="py-2 font-semibold">Powód</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((e) => (
                <tr key={e.id} className="border-b border-line last:border-0">
                  <td className="whitespace-nowrap py-2 pr-3 tabular-nums">
                    {formatDate(e.timestamp)} {formatTime(e.timestamp)}
                  </td>
                  <td className="py-2 pr-3">{facilityName(facilities, e.facility)}</td>
                  <td className="py-2 pr-3 font-mono">{e.code_entered}</td>
                  <td className="py-2 pr-3">
                    {e.result === "granted" ? (
                      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-900 ring-1 ring-inset ring-green-300">
                        <span aria-hidden="true">✓</span> Wpuszczono
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-900 ring-1 ring-inset ring-red-300">
                        <span aria-hidden="true">✕</span> Odmowa
                      </span>
                    )}
                  </td>
                  <td className="py-2 text-muted">{e.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
