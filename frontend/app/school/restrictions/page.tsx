"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import {
  Button,
  Card,
  ErrorBox,
  FormField,
  PageSpinner,
  getErrorMessage,
  inputClass,
  useApiData,
} from "@/components/ui";
import { apiFetch } from "@/lib/api/client";
import type { Restrictions } from "@/types";

export default function SchoolRestrictionsPage() {
  const { data, loading, error, reload } = useApiData<Restrictions>("/api/school/restrictions/");

  return (
    <div className="flex max-w-lg flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Ograniczenia</h1>
        <p className="mt-1 text-sm text-muted">
          Zasady dla wszystkich obiektów szkoły. Puste pole oznacza brak ograniczenia.
        </p>
      </div>
      {loading ? (
        <PageSpinner label="Ładowanie ograniczeń…" />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => void reload()} />
      ) : (
        <RestrictionsForm initial={data ?? {}} />
      )}
    </div>
  );
}

type FieldKey = keyof Restrictions;

const FIELDS: { key: FieldKey; label: string; hint: string; max: number }[] = [
  { key: "min_age", label: "Minimalny wiek", hint: "W latach, np. 12.", max: 120 },
  {
    key: "max_group_size",
    label: "Maksymalna wielkość grupy",
    hint: "Liczba osób na jedną rezerwację.",
    max: 1000,
  },
];

const toText = (n: number | undefined | null) => (n === undefined || n === null ? "" : String(n));

function RestrictionsForm({ initial }: { initial: Restrictions }) {
  const [values, setValues] = useState<Record<FieldKey, string>>({
    min_age: toText(initial.min_age),
    max_group_size: toText(initial.max_group_size),
  });
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSuccess(false);

    const nextErrors: Partial<Record<FieldKey, string>> = {};
    const payload: Restrictions = {};
    for (const field of FIELDS) {
      const raw = values[field.key].trim();
      if (raw === "") continue; // optional: omitted = no restriction
      const n = Number(raw);
      if (!Number.isInteger(n) || n < 1 || n > field.max) {
        nextErrors[field.key] = `Podaj liczbę całkowitą od 1 do ${field.max}.`;
      } else {
        payload[field.key] = n;
      }
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const saved = await apiFetch<Restrictions | undefined>("/api/school/restrictions/", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      const result = saved ?? payload;
      setValues({
        min_age: toText(result.min_age),
        max_group_size: toText(result.max_group_size),
      });
      setSuccess(true);
    } catch (err) {
      setFormError(getErrorMessage(err, "Nie udało się zapisać ograniczeń."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {FIELDS.map((field) => (
          <FormField
            key={field.key}
            label={field.label}
            htmlFor={field.key}
            hint={field.hint}
            error={errors[field.key]}
          >
            <input
              id={field.key}
              type="number"
              inputMode="numeric"
              min={1}
              max={field.max}
              step={1}
              value={values[field.key]}
              onChange={(e) => {
                setValues((v) => ({ ...v, [field.key]: e.target.value }));
                setSuccess(false);
              }}
              aria-invalid={errors[field.key] ? true : undefined}
              aria-describedby={errors[field.key] ? `${field.key}-error` : undefined}
              placeholder="Bez ograniczenia"
              className={inputClass}
            />
          </FormField>
        ))}

        {formError && (
          <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
            {formError}
          </p>
        )}
        {success && (
          <p role="status" className="rounded-xl bg-green-50 px-3 py-2 text-sm text-green-900">
            ✓ Zapisano ograniczenia.
          </p>
        )}

        <Button type="submit" loading={saving} fullWidth>
          Zapisz
        </Button>
      </form>
    </Card>
  );
}
