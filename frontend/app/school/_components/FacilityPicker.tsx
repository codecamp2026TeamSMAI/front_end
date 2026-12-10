"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { EmptyState, ErrorBox, FacilitySelect, PageSpinner, useFacilities } from "@/components/ui";
import type { Facility } from "@/types";

interface FacilityPickerProps {
  /** Renders the page content for the selected facility. */
  children: (facility: Facility) => ReactNode;
}

/** Loads the school's facilities, shows a dropdown and renders children for the selected one. */
export function FacilityPicker({ children }: FacilityPickerProps) {
  const { data: facilities, loading, error, reload } = useFacilities();
  const [selectedId, setSelectedId] = useState<number | "">("");

  if (loading) return <PageSpinner label="Ładowanie obiektów…" />;
  if (error) return <ErrorBox message={error} onRetry={() => void reload()} />;
  if (!facilities || facilities.length === 0) {
    return <EmptyState text="Do Twojej szkoły nie jest przypisany żaden obiekt." />;
  }

  const selected = facilities.find((f) => f.id === selectedId) ?? facilities[0];

  return (
    <div className="flex flex-col gap-5">
      <FacilitySelect
        id="facility"
        facilities={facilities}
        value={selected.id}
        onChange={(v) => setSelectedId(v)}
        className="max-w-sm"
      />
      {/* key resets the child state when the facility changes */}
      <div key={selected.id}>{children(selected)}</div>
    </div>
  );
}
