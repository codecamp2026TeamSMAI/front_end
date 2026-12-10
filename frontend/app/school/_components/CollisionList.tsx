import { formatDate, formatTimeRange } from "@/lib/format/time";

// S3: the backend has not defined whether saving a block / closed date returns affected
// reservations. We only *display* such a list if the response happens to contain one;
// no collision logic is computed on the frontend.

export interface CollisionItem {
  id?: number;
  start: string;
  end: string;
  user?: string;
}

const CANDIDATE_KEYS = ["affected_reservations", "collisions", "conflicts"] as const;

function isCollisionItem(value: unknown): value is CollisionItem {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { start?: unknown }).start === "string" &&
    typeof (value as { end?: unknown }).end === "string"
  );
}

/** Returns the affected reservations from a save response, or [] if there are none. */
export function extractCollisions(response: unknown): CollisionItem[] {
  if (typeof response !== "object" || response === null) return [];
  for (const key of CANDIDATE_KEYS) {
    const list = (response as Record<string, unknown>)[key];
    if (Array.isArray(list)) return list.filter(isCollisionItem);
  }
  return [];
}

export function CollisionList({ items }: { items: CollisionItem[] }) {
  if (items.length === 0) return null;
  return (
    <div
      role="status"
      className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950"
    >
      <p className="font-semibold">Kolizje ({items.length})</p>
      <p className="mt-1 text-sm">Ta zmiana dotyczy istniejących rezerwacji:</p>
      <ul className="mt-2 flex flex-col gap-1 text-sm">
        {items.map((item, i) => (
          <li key={item.id ?? i}>
            {formatDate(item.start)}, {formatTimeRange(item.start, item.end)}
            {item.user ? ` — ${item.user}` : ""}
          </li>
        ))}
      </ul>
    </div>
  );
}
