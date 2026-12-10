"use client";

import { useState } from "react";
import {
  Button,
  Card,
  EmptyState,
  ErrorBox,
  FacilitySelect,
  FormField,
  PageSpinner,
  ReservationStatusBadge,
  facilityName,
  inputClass,
  reservationStatusLabels,
  useApiData,
  useFacilities,
} from "@/components/ui";
import { formatDate, formatPricePln, formatTimeRange, getTodayWarsawDate } from "@/lib/format/time";
import type { OperatorReservation, ReservationStatus } from "@/types";

const STATUSES = Object.keys(reservationStatusLabels) as ReservationStatus[];

export default function OperatorReservationsPage() {
  const facilities = useFacilities();
  const [facility, setFacility] = useState<number | "">("");
  const [date, setDate] = useState("");
  const [status, setStatus] = useState<ReservationStatus | "">("");

  const params = new URLSearchParams();
  if (facility !== "") params.set("facility", String(facility));
  if (date) params.set("date", date);
  if (status) params.set("status", status);
  const query = params.toString();

  const { data, loading, error, reload } = useApiData<OperatorReservation[]>(
    `/api/operator/reservations/${query ? `?${query}` : ""}`,
  );

  const hasFilters = facility !== "" || date !== "" || status !== "";
  const reservations = [...(data ?? [])].sort((a, b) => a.start.localeCompare(b.start));

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold tracking-tight">Rezerwacje</h1>

      <Card>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
          <FacilitySelect
            id="filter-facility"
            facilities={facilities.data ?? []}
            value={facility}
            onChange={setFacility}
            allLabel="Wszystkie obiekty"
          />
          <FormField label="Data" htmlFor="filter-date">
            <input
              id="filter-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={inputClass}
            />
          </FormField>
          <FormField label="Status" htmlFor="filter-status">
            <select
              id="filter-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ReservationStatus | "")}
              className={inputClass}
            >
              <option value="">Wszystkie statusy</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {reservationStatusLabels[s]}
                </option>
              ))}
            </select>
          </FormField>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setDate(getTodayWarsawDate())}>
              Dzisiaj
            </Button>
            {hasFilters && (
              <Button
                variant="secondary"
                onClick={() => {
                  setFacility("");
                  setDate("");
                  setStatus("");
                }}
              >
                Wyczyść
              </Button>
            )}
          </div>
        </div>
        {facilities.error && (
          <p className="mt-2 text-sm text-red-700">Nie udało się wczytać listy obiektów.</p>
        )}
      </Card>

      <Card>
        {loading ? (
          <PageSpinner label="Ładowanie rezerwacji…" />
        ) : error ? (
          <ErrorBox message={error} onRetry={() => void reload()} />
        ) : reservations.length === 0 ? (
          <EmptyState
            text={hasFilters ? "Brak rezerwacji dla wybranych filtrów." : "Brak rezerwacji."}
          />
        ) : (
          <div className="-mx-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Obiekt</th>
                  <th className="py-2 pr-3 font-semibold">Użytkownik</th>
                  <th className="py-2 pr-3 font-semibold">Data</th>
                  <th className="py-2 pr-3 font-semibold">Godziny</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 text-right font-semibold">Cena</th>
                </tr>
              </thead>
              <tbody>
                {reservations.map((r) => (
                  <tr key={r.id} className="border-b border-line last:border-0">
                    <td className="py-2 pr-3 font-medium">
                      {facilityName(facilities.data, r.facility)}
                    </td>
                    <td className="py-2 pr-3">{r.user}</td>
                    <td className="py-2 pr-3 tabular-nums">{formatDate(r.start)}</td>
                    <td className="py-2 pr-3 tabular-nums">{formatTimeRange(r.start, r.end)}</td>
                    <td className="py-2 pr-3">
                      <ReservationStatusBadge status={r.status} />
                    </td>
                    <td className="py-2 text-right tabular-nums">{formatPricePln(r.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
