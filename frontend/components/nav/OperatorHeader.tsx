"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api/client";
import { usePolling } from "@/lib/hooks/usePolling";
import type { Alert } from "@/types";
import { AdminHeader } from "./AdminHeader";

/** Fired by the alerts page after resolving one, so the badge updates without waiting. */
export const ALERTS_CHANGED_EVENT = "spd:alerts-changed";

const ALERT_POLL_MS = 10_000;

export function OperatorHeader() {
  const [unresolved, setUnresolved] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const alerts = await apiFetch<Alert[]>("/api/operator/alerts/");
      setUnresolved(alerts.filter((a) => !a.resolved).length);
    } catch {
      // Badge is best-effort; the alerts page shows real errors.
    }
  }, []);

  usePolling(refresh, ALERT_POLL_MS);

  useEffect(() => {
    const onChange = () => void refresh();
    window.addEventListener(ALERTS_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(ALERTS_CHANGED_EVENT, onChange);
  }, [refresh]);

  return (
    <AdminHeader
      title="Panel MOSiR"
      links={[
        { href: "/operator/reservations", label: "Rezerwacje" },
        { href: "/operator/access-events", label: "Dziennik wejść" },
        { href: "/operator/alerts", label: "Alerty", badge: unresolved },
      ]}
    />
  );
}
