"use client";

import type { ReactNode } from "react";

// Plain Tailwind placeholders — easy to swap with Person B's components/ui/* later.

export function ResidentLoading({ label = "Ładowanie danych..." }: { label?: string }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 rounded-xl border border-line bg-surface px-6 py-12 text-center"
      role="status"
      aria-live="polite"
    >
      <div
        className="h-7 w-7 animate-spin rounded-full border-2 border-line border-t-ink"
        aria-hidden="true"
      />
      <p className="text-sm font-medium text-muted">{label}</p>
    </div>
  );
}

export function ResidentError({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-5 text-rose-950"
      role="alert"
    >
      <p className="text-sm font-semibold">Coś poszło nie tak</p>
      <p className="mt-1 text-sm text-rose-900">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex min-h-10 items-center justify-center rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-forest"
        >
          Spróbuj ponownie
        </button>
      )}
    </div>
  );
}

export function ResidentEmpty({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-surface px-6 py-10 text-center">
      <p className="font-display text-base font-semibold text-ink">{title}</p>
      {description && <p className="mt-1.5 text-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
