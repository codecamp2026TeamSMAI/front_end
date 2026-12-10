"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import Link from "next/link";
import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { formatPricePln } from "@/lib/format/time";
import type { Facility, FacilityState } from "@/types";
import { FACILITY_STATE_LABELS, FACILITY_TYPE_LABELS } from "./labels";

const LUBLIN_CENTER: [number, number] = [51.2465, 22.545];

const PIN_COLOR_BY_STATE: Record<FacilityState, string> = {
  free: "#059669",
  booked: "#d97706",
  school_hours: "#0284c7",
  closed: "#57534e",
};

function createFacilityIcon(state: FacilityState): L.DivIcon {
  const color = PIN_COLOR_BY_STATE[state];
  return L.divIcon({
    className: "spd-map-pin",
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
    html: `<div style="width:28px;height:28px;border-radius:9999px 9999px 9999px 2px;transform:rotate(-45deg);background:${color};border:3px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;"><span style="width:8px;height:8px;border-radius:9999px;background:#ffffff;display:block;"></span></div>`,
  });
}

function FitMapToFacilities({ facilities }: { facilities: Facility[] }) {
  const map = useMap();

  useEffect(() => {
    if (facilities.length === 0) {
      map.setView(LUBLIN_CENTER, 12);
      return;
    }

    if (facilities.length === 1) {
      map.setView([facilities[0].lat, facilities[0].lng], 15);
      return;
    }

    const bounds = L.latLngBounds(
      facilities.map((facility) => [facility.lat, facility.lng] as [number, number]),
    );
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
  }, [facilities, map]);

  return null;
}

export default function FacilityMap({ facilities }: { facilities: Facility[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
      <div className="h-[420px] w-full sm:h-[480px]">
        <MapContainer
          center={LUBLIN_CENTER}
          zoom={12}
          scrollWheelZoom
          className="z-0 h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitMapToFacilities facilities={facilities} />

          {facilities.map((facility) => (
            <Marker
              key={facility.id}
              position={[facility.lat, facility.lng]}
              icon={createFacilityIcon(facility.status)}
            >
              <Popup>
                <div className="min-w-[190px] font-sans text-ink">
                  <p className="text-[11px] font-semibold text-muted">
                    {FACILITY_TYPE_LABELS[facility.type]} ·{" "}
                    {FACILITY_STATE_LABELS[facility.status]}
                  </p>
                  <p className="mt-1 font-display text-sm font-bold leading-snug text-ink">
                    {facility.name}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">{facility.address}</p>
                  <p className="mt-1.5 text-xs font-bold text-ink">
                    {formatPricePln(facility.price_per_hour)} / godz.
                  </p>
                  <Link
                    href={`/facilities/${facility.id}`}
                    className="mt-2.5 inline-flex w-full items-center justify-center rounded-lg bg-ink px-3 py-1.5 text-xs font-bold !text-white no-underline hover:bg-forest"
                  >
                    Sprawdź terminy →
                  </Link>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* Compact color legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line bg-surface px-4 py-2.5 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" aria-hidden="true" />
          Wolny
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-600" aria-hidden="true" />
          Zajęte
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-600" aria-hidden="true" />
          Godziny szkolne
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-stone-600" aria-hidden="true" />
          Zamknięte
        </span>
      </div>
    </div>
  );
}
