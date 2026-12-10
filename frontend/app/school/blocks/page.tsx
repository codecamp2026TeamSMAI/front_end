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
import type { Facility, SchoolBlock } from "@/types";
import { CollisionList, extractCollisions } from "../_components/CollisionList";
import type { CollisionItem } from "../_components/CollisionList";
import { FacilityPicker } from "../_components/FacilityPicker";

// 0 = Monday … 6 = Sunday (API convention)
const WEEKDAYS = [
  "Poniedziałek",
  "Wtorek",
  "Środa",
  "Czwartek",
  "Piątek",
  "Sobota",
  "Niedziela",
] as const;

/** Backend may send "HH:MM:SS"; show and edit as "HH:MM". */
const hhmm = (t: string) => t.slice(0, 5);

interface BlockForm {
  weekday: number;
  start_time: string;
  end_time: string;
}

const EMPTY_FORM: BlockForm = { weekday: 0, start_time: "08:00", end_time: "15:00" };

export default function SchoolBlocksPage() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Godziny szkolne</h1>
        <p className="mt-1 text-sm text-muted">
          W tych godzinach obiekt jest zarezerwowany dla szkoły i niedostępny dla mieszkańców.
        </p>
      </div>
      <FacilityPicker>{(facility) => <BlocksForFacility facility={facility} />}</FacilityPicker>
    </div>
  );
}

function BlocksForFacility({ facility }: { facility: Facility }) {
  const { data, loading, error, reload } = useApiData<SchoolBlock[]>(
    `/api/school/blocks/?facility=${facility.id}`,
  );

  const [form, setForm] = useState<BlockForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [collisions, setCollisions] = useState<CollisionItem[]>([]);
  const [success, setSuccess] = useState<string | null>(null);

  // Filter client-side too, in case the backend ignores ?facility=.
  const blocks = (data ?? [])
    .filter((b) => b.facility === facility.id)
    .sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time));

  function startEdit(block: SchoolBlock) {
    setEditingId(block.id);
    setForm({
      weekday: block.weekday,
      start_time: hhmm(block.start_time),
      end_time: hhmm(block.end_time),
    });
    setFormError(null);
    setSuccess(null);
    setCollisions([]);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSuccess(null);
    setCollisions([]);

    if (!form.start_time || !form.end_time) {
      setFormError("Podaj godzinę rozpoczęcia i zakończenia.");
      return;
    }
    if (form.start_time >= form.end_time) {
      setFormError("Godzina rozpoczęcia musi być wcześniejsza niż zakończenia.");
      return;
    }

    setSaving(true);
    try {
      const body = JSON.stringify({ facility: facility.id, ...form });
      const response = await apiFetch<unknown>(
        editingId === null ? "/api/school/blocks/" : `/api/school/blocks/${editingId}/`,
        { method: editingId === null ? "POST" : "PUT", body },
      );
      setCollisions(extractCollisions(response));
      setSuccess(editingId === null ? "Dodano blok godzin." : "Zapisano zmiany.");
      setEditingId(null);
      setForm(EMPTY_FORM);
      await reload({ silent: true });
    } catch (err) {
      setFormError(getErrorMessage(err, "Nie udało się zapisać bloku."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(block: SchoolBlock) {
    const label = `${WEEKDAYS[block.weekday]} ${hhmm(block.start_time)}–${hhmm(block.end_time)}`;
    if (!window.confirm(`Usunąć blok: ${label}?`)) return;
    setListError(null);
    setSuccess(null);
    setDeletingId(block.id);
    try {
      await apiFetch<void>(`/api/school/blocks/${block.id}/`, { method: "DELETE" });
      if (editingId === block.id) cancelEdit();
      await reload({ silent: true });
    } catch (err) {
      setListError(getErrorMessage(err, "Nie udało się usunąć bloku."));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <Card title="Bloki tygodniowe">
        {loading ? (
          <PageSpinner label="Ładowanie godzin…" />
        ) : error ? (
          <ErrorBox message={error} onRetry={() => void reload()} />
        ) : blocks.length === 0 ? (
          <EmptyState text="Brak godzin szkolnych dla tego obiektu. Dodaj pierwszy blok w formularzu." />
        ) : (
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Dzień</th>
                  <th className="py-2 pr-3 font-semibold">Od</th>
                  <th className="py-2 pr-3 font-semibold">Do</th>
                  <th className="py-2 text-right font-semibold">
                    <span className="sr-only">Akcje</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {blocks.map((block) => (
                  <tr
                    key={block.id}
                    className={`border-b border-line last:border-0 ${editingId === block.id ? "bg-forest-soft" : ""}`}
                  >
                    <td className="py-2 pr-3 font-medium">{WEEKDAYS[block.weekday] ?? "?"}</td>
                    <td className="py-2 pr-3 tabular-nums">{hhmm(block.start_time)}</td>
                    <td className="py-2 pr-3 tabular-nums">{hhmm(block.end_time)}</td>
                    <td className="py-2">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="secondary" onClick={() => startEdit(block)}>
                          Edytuj
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          loading={deletingId === block.id}
                          onClick={() => void handleDelete(block)}
                        >
                          Usuń
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {listError && <ErrorBox className="mt-3" message={listError} />}
      </Card>

      <div className="flex flex-col gap-4">
        <Card title={editingId === null ? "Dodaj blok" : "Edytuj blok"}>
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <FormField label="Dzień tygodnia" htmlFor="weekday">
              <select
                id="weekday"
                value={form.weekday}
                onChange={(e) => setForm((f) => ({ ...f, weekday: Number(e.target.value) }))}
                className={inputClass}
              >
                {WEEKDAYS.map((name, i) => (
                  <option key={name} value={i}>
                    {name}
                  </option>
                ))}
              </select>
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Od" htmlFor="start_time">
                <input
                  id="start_time"
                  type="time"
                  value={form.start_time}
                  onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))}
                  aria-invalid={formError ? true : undefined}
                  className={inputClass}
                />
              </FormField>
              <FormField label="Do" htmlFor="end_time">
                <input
                  id="end_time"
                  type="time"
                  value={form.end_time}
                  onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))}
                  aria-invalid={formError ? true : undefined}
                  className={inputClass}
                />
              </FormField>
            </div>

            {formError && (
              <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
                {formError}
              </p>
            )}

            <div className="flex gap-2">
              <Button type="submit" loading={saving} fullWidth>
                {editingId === null ? "Dodaj" : "Zapisz"}
              </Button>
              {editingId !== null && (
                <Button variant="secondary" onClick={cancelEdit} disabled={saving}>
                  Anuluj
                </Button>
              )}
            </div>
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
