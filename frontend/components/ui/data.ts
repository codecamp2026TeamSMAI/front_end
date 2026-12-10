"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api/client";
import type { Facility } from "@/types";

/** Turns any thrown value into a Polish, user-facing message (never a stack trace). */
export function getErrorMessage(
  error: unknown,
  fallback = "Coś poszło nie tak. Spróbuj ponownie.",
): string {
  if (error instanceof ApiError && error.detail) {
    return error.detail;
  }
  return fallback;
}

export interface ApiData<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  /** Re-fetches. Pass `{ silent: true }` to keep showing old data while loading. */
  reload: (options?: { silent?: boolean }) => Promise<void>;
}

/** GETs `path` on mount and whenever it changes. Pass `null` to skip fetching. */
export function useApiData<T>(path: string | null): ApiData<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(path !== null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (silent: boolean, isCancelled: () => boolean) => {
      if (path === null) return;
      if (!silent) setLoading(true);
      try {
        const result = await apiFetch<T>(path);
        if (isCancelled()) return;
        setData(result);
        setError(null);
      } catch (err) {
        if (isCancelled()) return;
        setError(getErrorMessage(err, "Nie udało się pobrać danych."));
      } finally {
        if (!isCancelled()) setLoading(false);
      }
    },
    [path],
  );

  useEffect(() => {
    let cancelled = false;
    setData(null);
    void load(false, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [load]);

  const reload = useCallback(
    (options?: { silent?: boolean }) => load(options?.silent ?? false, () => false),
    [load],
  );

  return { data, loading, error, reload };
}

/** Facilities visible to the current user (school admins get only their school's). */
export function useFacilities(): ApiData<Facility[]> {
  return useApiData<Facility[]>("/api/facilities/");
}
