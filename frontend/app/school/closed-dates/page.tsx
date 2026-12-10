"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import {
  Button,
  Card,
  EmptyState,
  ErrorBox,
  FormField,
  PageSpinner,
  getErrorMessage,
  inputClass,
  useApiData,
} from "@/components/ui";
import { apiFetch } from "@/lib/api/client";
import { formatDateLong, getTodayWarsawDate } from "@/lib/format/time";
import type { ClosedDate, Facility } from "@/types";
import { CollisionList, extractCollisions } from "../_components/CollisionList";
import type { CollisionItem } from "../_components/CollisionList";
import { FacilityPicker } from "../_components/FacilityPicker";

/** "YYYY-MM-DD" -> e.g. "czw., 17 grudnia 2026". Noon UTC keeps the same calendar day in Warsaw. */
const formatDay = (date: string) => formatDateLong(`${date}T12:00:00Z`);

export default function SchoolClosedDatesPage() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dni zamknięte</h1>
        <p className="mt-1 text-sm text-muted">
          W te dni obiekt jest zamknięty dla mieszkańców (np. dzień otwarty, remont).
        </p>
      </div>
      <FacilityPicker>
        {(facility) => <ClosedDatesForFacility facility={facility} />}
      </FacilityPicker>
    </div>
  );
}

function ClosedDatesForFacility({ facility }: { facility: Facility }) {
  const { data, loading, error, reload } = useApiData<ClosedDate[]>(
    `/api/school/closed-dates/?facility=${facility.id}`,
  );

  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");
  const [dateError, setDateError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [collisions, setCollisions] = useState<CollisionItem[]>([]);
  const [success, setSuccess] = useState<string | null>(null);

  const today = getTodayWarsawDate();
  const closedDates = (data ?? [])
    .filter((c) => c.facility === facility.id)
    .sort((a, b) => a.date.localeCompare(b.date));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSuccess(null);
    setCollisions([]);

    if (!date) {
      setDateError("Wybierz datę.");
      return;
    }
    setDateError(undefined);

    setSaving(true);
    try {
      const response = await apiFetch<unknown>("/api/school/closed-dates/", {
        method: "POST",
        body: JSON.stringify({ facility: facility.id, date, reason: reason.trim() }),
      });
      setCollisions(extractCollisions(response));
      setSuccess(`Dodano dzień zamknięty: ${formatDay(date)}.`);
      setDate("");
      setReason("");
      await reload({ silent: true });
    } catch (err) {
      setFormError(getErrorMessage(err, "Nie udało się dodać dnia zamkniętego."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: ClosedDate) {
    if (!window.confirm(`Usunąć dzień zamknięty ${formatDay(item.date)}?`)) return;
    setListError(null);
    setSuccess(null);
    setDeletingId(item.id);
    try {
      await apiFetch<void>(`/api/school/closed-dates/${item.id}/`, { method: "DELETE" });
      await reload({ silent: true });
    } catch (err) {
      setListError(getErrorMessage(err, "Nie udało się usunąć dnia zamkniętego."));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <Card title="Zaplanowane zamknięcia">
        {loading ? (
          <PageSpinner label="Ładowanie dni zamkniętych…" />
        ) : error ? (
          <ErrorBox message={error} onRetry={() => void reload()} />
        ) : closedDates.length === 0 ? (
          <EmptyState text="Brak dni zamkniętych dla tego obiektu." />
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {closedDates.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-medium">
                    {formatDay(item.date)}
                    {item.date < today && (
                      <span className="ml-2 text-xs font-normal text-muted">(minął)</span>
                    )}
                  </p>
                  <p className="truncate text-sm text-muted">
                    {item.reason || "Bez podanego powodu"}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="danger"
                  loading={deletingId === item.id}
                  onClick={() => void handleDelete(item)}
                >
                  Usuń
                </Button>
              </li>
            ))}
          </ul>
        )}
        {listError && <ErrorBox className="mt-3" message={listError} />}
      </Card>

      <div className="flex flex-col gap-4">
        <Card title="Dodaj dzień zamknięty">
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <FormField label="Data" htmlFor="date" error={dateError}>
              <input
                id="date"
                type="date"
                min={today}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                aria-invalid={dateError ? true : undefined}
                aria-describedby={dateError ? "date-error" : undefined}
                className={inputClass}
              />
            </FormField>
            <FormField label="Powód" htmlFor="reason" hint="Np. „Dzień otwarty”, „Remont”.">
              <input
                id="reason"
                type="text"
                maxLength={200}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Dzień otwarty"
                className={inputClass}
              />
            </FormField>

            {formError && (
              <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
                {formError}
              </p>
            )}

            <Button type="submit" loading={saving} fullWidth>
              Dodaj
            </Button>
          </form>
        </Card>

        {success && (
          <p role="status" className="rounded-xl bg-green-50 px-3 py-2 text-sm text-green-900">
            ✓ {success}
          </p>
        )}
        <CollisionList items={collisions} />
      </div>
    </div>
  );
}
