"use client";

import Link from "next/link";
import { formatPricePln } from "@/lib/format/time";
import type { Facility } from "@/types";
import {
  FACILITY_STATE_BADGE_CLASSES,
  FACILITY_STATE_LABELS,
  FACILITY_TYPE_ACCENT,
  FACILITY_TYPE_LABELS,
} from "./labels";

export function FacilityCard({ facility }: { facility: Facility }) {
  return (
    <Link
      href={`/facilities/${facility.id}`}
      className="group flex flex-col justify-between rounded-xl border border-line bg-surface p-4 transition hover:border-ink/40 hover:shadow-sm active:scale-[0.99]"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-wide ${FACILITY_TYPE_ACCENT[facility.type]}`}
          >
            {FACILITY_TYPE_LABELS[facility.type]}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${FACILITY_STATE_BADGE_CLASSES[facility.status]}`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                facility.status === "free"
                  ? "bg-emerald-600"
                  : facility.status === "booked"
                    ? "bg-amber-600"
                    : facility.status === "school_hours"
                      ? "bg-sky-600"
                      : "bg-stone-500"
              }`}
              aria-hidden="true"
            />
            {FACILITY_STATE_LABELS[facility.status]}
          </span>
        </div>

        <h2 className="mt-3 font-display text-lg font-bold leading-snug tracking-tight text-ink group-hover:text-forest">
          {facility.name}
        </h2>
        <p className="mt-1 text-xs text-muted">{facility.school_name}</p>
        <p className="mt-2 text-sm text-ink/85">{facility.address}</p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
        <div>
          <span className="text-base font-bold tabular-nums text-ink">
            {formatPricePln(facility.price_per_hour)}
          </span>
          <span className="text-xs text-muted"> / godz.</span>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-forest transition-transform group-hover:translate-x-0.5">
          Sprawdź terminy
          <span aria-hidden="true">→</span>
        </span>
      </div>
    </Link>
  );
}
