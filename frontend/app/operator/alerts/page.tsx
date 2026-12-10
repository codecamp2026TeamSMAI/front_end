"use client";

import { useCallback, useState } from "react";
import {
  Button,
  EmptyState,
  ErrorBox,
  PageSpinner,
  facilityName,
  getErrorMessage,
  useFacilities,
} from "@/components/ui";
import { ALERTS_CHANGED_EVENT } from "@/components/nav/OperatorHeader";
import { apiFetch } from "@/lib/api/client";
import { formatDate, formatTime } from "@/lib/format/time";
import { usePolling } from "@/lib/hooks/usePolling";
import type { Alert } from "@/types";

const POLL_MS = 10_000;

const ALERT_TYPE_LABELS: Record<string, string> = {
  wrong_attempts: "5 błędnych prób kodu",
};

const alertLabel = (type: string) => ALERT_TYPE_LABELS[type] ?? type;

export default function OperatorAlertsPage() {
  const facilities = useFacilities();
  const [alerts, setAlerts] = useState<Alert[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resolvingId, setResolvingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setAlerts(await apiFetch<Alert[]>("/api/operator/alerts/"));
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, "Nie udało się pobrać alertów."));
    }
  }, []);

  usePolling(load, POLL_MS);

  async function resolve(alert: Alert) {
    setActionError(null);
    setResolvingId(alert.id);
    try {
      const updated = await apiFetch<Alert | undefined>(`/api/operator/alerts/${alert.id}/`, {
        method: "PATCH",
        body: JSON.stringify({ resolved: true }),
      });
      setAlerts((prev) =>
        (prev ?? []).map((a) => (a.id === alert.id ? (updated ?? { ...a, resolved: true }) : a)),
      );
      window.dispatchEvent(new Event(ALERTS_CHANGED_EVENT));
    } catch (err) {
      setActionError(getErrorMessage(err, "Nie udało się oznaczyć alertu jako rozwiązanego."));
    } finally {
      setResolvingId(null);
    }
  }

  // Unresolved first, then newest first.
  const sorted = [...(alerts ?? [])].sort(
    (a, b) => Number(a.resolved) - Number(b.resolved) || b.created_at.localeCompare(a.created_at),
  );
  const unresolvedCount = sorted.filter((a) => !a.resolved).length;

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Alerty</h1>
        <p className="mt-1 text-sm text-muted">
          {alerts === null
            ? "Zdarzenia wymagające uwagi operatora."
            : unresolvedCount > 0
              ? `Nierozwiązane: ${unresolvedCount}`
              : "Wszystkie alerty są rozwiązane."}
        </p>
      </div>

      {actionError && <ErrorBox message={actionError} />}

      {alerts === null ? (
        error ? (
          <ErrorBox message={error} onRetry={() => void load()} />
        ) : (
          <PageSpinner label="Ładowanie alertów…" />
        )
      ) : (
        <>
          {error && (
            <p role="alert" className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
              {error} Pokazuję ostatnie pobrane dane.
            </p>
          )}
          {sorted.length === 0 ? (
            <EmptyState text="Brak alertów." />
          ) : (
            <ul className="flex flex-col gap-3">
              {sorted.map((alert) => (
                <li
                  key={alert.id}
                  className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                    alert.resolved
                      ? "border-line bg-surface text-muted"
                      : "border-red-300 bg-red-50 text-red-950 shadow-sm"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-semibold">
                      <span aria-hidden="true">{alert.resolved ? "✓ " : "⚠️ "}</span>
                      {alertLabel(alert.type)}
                      <span className="sr-only">
                        {alert.resolved ? " (rozwiązany)" : " (nierozwiązany)"}
                      </span>
                    </p>
                    <p className="mt-0.5 text-sm">
                      {facilityName(facilities.data, alert.facility)} ·{" "}
                      <span className="tabular-nums">
                        {formatDate(alert.created_at)} {formatTime(alert.created_at)}
                      </span>
                    </p>
                  </div>
                  {alert.resolved ? (
                    <span className="text-sm font-semibold">Rozwiązany</span>
                  ) : (
                    <Button
                      size="sm"
                      loading={resolvingId === alert.id}
                      onClick={() => void resolve(alert)}
                    >
                      Oznacz jako rozwiązany
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
