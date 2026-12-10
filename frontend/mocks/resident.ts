import { ApiError } from "@/lib/api/errors";
import { getTodayWarsawDate } from "@/lib/format/time";
import type {
  AvailabilitySlot,
  CreateReservationRequest,
  Facility,
  FacilityAvailability,
  LockOpenRequest,
  LockOpenResponse,
  PayReservationResponse,
  Reservation,
  Ticket,
} from "@/types";
import type { MockHandlerResult } from "./index";

// [ASSUMED] Mock dataset and stateful simulation for resident endpoints.

const STORAGE_KEY = "spd_mock_resident_state_v1";
const MOCK_DELAY_MS = 160;
const NEW_HOLD_DURATION_MS = 45_000; // 45s hold: enough for S1 payment, short enough to test S2 expiry.
const DEMO_EXPIRING_HOLD_MS = 30_000; // ~30s expiring reservation for instant S2 demo.
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_FAILURES = 5;

const SEED_FACILITIES: Facility[] = [
  {
    id: 1,
    name: "Orlik przy ul. Husarskiej",
    type: "orlik",
    address: "ul. Husarska 12, 20-551 Lublin",
    lat: 51.2368,
    lng: 22.5174,
    price_per_hour: 60,
    status: "free",
    school_name: "Szkoła Podstawowa nr 46 im. Króla Jana III Sobieskiego",
  },
  {
    id: 2,
    name: "Pływalnia szkolna — SP 5",
    type: "pool",
    address: "ul. Smyczkowa 3, 20-844 Lublin",
    lat: 51.2665,
    lng: 22.5504,
    price_per_hour: 110,
    status: "free",
    school_name: "Szkoła Podstawowa nr 5 im. Króla Władysława Łokietka",
  },
  {
    id: 3,
    name: "Orlik Czechów — SP 16",
    type: "orlik",
    address: "ul. Poturzyńska 2, 20-853 Lublin",
    lat: 51.2718,
    lng: 22.5482,
    price_per_hour: 55,
    status: "booked",
    school_name: "Szkoła Podstawowa nr 16 im. Fryderyka Chopina",
  },
  {
    id: 4,
    name: "Sala gimnastyczna — SP 23",
    type: "gym",
    address: "ul. Radości 12, 20-530 Lublin",
    lat: 51.2286,
    lng: 22.5198,
    price_per_hour: 85,
    status: "school_hours",
    school_name: "Szkoła Podstawowa nr 23 im. Olimpijczyków Polskich",
  },
  {
    id: 5,
    name: "Hala sportowa — IX LO",
    type: "gym",
    address: "ul. Struga 6, 20-709 Lublin",
    lat: 51.2362,
    lng: 22.5336,
    price_per_hour: 95,
    status: "closed",
    school_name: "IX Liceum Ogólnokształcące im. Mikołaja Kopernika",
  },
];

interface StoredMockState {
  nextReservationId: number;
  reservations: Reservation[];
  tickets: Record<number, Ticket>;
  /** Keys formatted as `${facilityId}|${startIso}` that simulate a 409 race conflict. */
  conflictTriggeredSlots: string[];
  /** Failed lock attempts timestamps per facilityId for 429 rate-limit simulation. */
  failedLockAttempts: Record<number, number[]>;
}

let memoryState: StoredMockState | null = null;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function warsawLocalToIso(dateStr: string, hour: number, minute = 0): string {
  const [yearStr, monthStr, dayStr] = dateStr.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return new Date().toISOString();
  }

  const guessUtc = Date.UTC(year, month - 1, day, hour, minute, 0);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Warsaw",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(guessUtc));

  const getPart = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);

  const warsawAsUtc = Date.UTC(
    getPart("year"),
    getPart("month") - 1,
    getPart("day"),
    getPart("hour"),
    getPart("minute"),
    0,
  );
  const offsetMs = warsawAsUtc - guessUtc;
  return new Date(guessUtc - offsetMs).toISOString();
}

function createInitialState(): StoredMockState {
  const today = getTodayWarsawDate();
  const now = Date.now();

  const paidStart = warsawLocalToIso(today, 16, 0);
  const paidEnd = warsawLocalToIso(today, 17, 0);

  const expiringStart = warsawLocalToIso(today, 18, 0);
  const expiringEnd = warsawLocalToIso(today, 19, 0);

  const seededPaid: Reservation = {
    id: 101,
    facility: 1,
    start: paidStart,
    end: paidEnd,
    status: "paid",
    expires_at: new Date(now + 60 * 60 * 1000).toISOString(),
    price: 60,
  };

  const seededExpiring: Reservation = {
    id: 102,
    facility: 2,
    start: expiringStart,
    end: expiringEnd,
    status: "pending",
    expires_at: new Date(now + DEMO_EXPIRING_HOLD_MS).toISOString(),
    price: 110,
  };

  const seededTicket: Ticket = {
    code: "SPD-4821",
    qr_payload: "SPD:1:101:SPD-4821",
    valid_from: paidStart,
    valid_until: paidEnd,
    status: "active",
  };

  return {
    nextReservationId: 103,
    reservations: [seededPaid, seededExpiring],
    tickets: {
      101: seededTicket,
    },
    conflictTriggeredSlots: [],
    failedLockAttempts: {},
  };
}

function loadState(): StoredMockState {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredMockState;
        if (parsed && Array.isArray(parsed.reservations) && typeof parsed.tickets === "object") {
          memoryState = parsed;
          return syncExpirations(parsed);
        }
      }
    } catch {
      // Fall through to fresh initial state if storage is unreadable.
    }
  }

  if (!memoryState) {
    memoryState = createInitialState();
    saveState(memoryState);
  }
  return syncExpirations(memoryState);
}

function saveState(state: StoredMockState): void {
  memoryState = state;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage write errors in private mode.
    }
  }
}

function syncExpirations(state: StoredMockState): StoredMockState {
  const now = Date.now();
  let changed = false;

  for (const reservation of state.reservations) {
    if (reservation.status === "pending") {
      const expiresAtMs = new Date(reservation.expires_at).getTime();
      if (Number.isFinite(expiresAtMs) && now >= expiresAtMs) {
        reservation.status = "expired";
        changed = true;
      }
    }
  }

  if (changed) {
    saveState(state);
  }
  return state;
}

function generateAccessCode(reservationId: number): string {
  const num = ((reservationId * 7919 + 1307) % 9000) + 1000;
  return `SPD-${num}`;
}

function computeFacilityWithDynamicStatus(facility: Facility, state: StoredMockState): Facility {
  const hasActiveBooking = state.reservations.some(
    (r) => r.facility === facility.id && (r.status === "paid" || r.status === "pending"),
  );
  if (facility.id === 3 && hasActiveBooking) {
    return { ...facility, status: "booked" };
  }
  return { ...facility };
}

function buildAvailabilitySlots(
  facility: Facility,
  date: string,
  state: StoredMockState,
): AvailabilitySlot[] {
  // Base hourly slots from 14:00 to 22:00 Warsaw time covering all four states.
  const hours = [14, 15, 16, 17, 18, 19, 20, 21];

  return hours.map((hour): AvailabilitySlot => {
    const start = warsawLocalToIso(date, hour, 0);
    const end = warsawLocalToIso(date, hour + 1, 0);
    const slotKey = `${facility.id}|${start}`;

    // Facility 5 is undergoing maintenance (mostly closed).
    if (facility.id === 5) {
      if (hour === 14 || hour === 15) {
        return { start, end, state: "school_hours", reason: "Lekcje WF — IX LO" };
      }
      return {
        start,
        end,
        state: "closed",
        reason: "Prace konserwacyjne parkietu",
      };
    }

    // Standard school hours before 16:00.
    if (hour === 14) {
      return { start, end, state: "school_hours", reason: "Zajęcia wychowania fizycznego" };
    }
    if (hour === 15) {
      return { start, end, state: "school_hours", reason: "SKS — trening szkolny" };
    }

    // Late evening closing hour.
    if (hour === 21) {
      return { start, end, state: "closed", reason: "Obiekt zamknięty od 21:00" };
    }

    // Check active (paid or non-expired pending) reservations.
    const activeReservation = state.reservations.find(
      (r) =>
        r.facility === facility.id &&
        r.start === start &&
        (r.status === "paid" || r.status === "pending"),
    );
    if (activeReservation) {
      return {
        start,
        end,
        state: "booked",
        reason:
          activeReservation.status === "pending"
            ? "Tymczasowa blokada (oczekuje na płatność)"
            : "Termin zarezerwowany",
      };
    }

    // If the 409 demo conflict was already triggered for this slot, show it as booked.
    if (state.conflictTriggeredSlots.includes(slotKey)) {
      return {
        start,
        end,
        state: "booked",
        reason: "Zajęte przez innego użytkownika",
      };
    }

    // Pre-occupied slot on facility 3 at 17:00 so it shows booked state on default view.
    if (facility.id === 3 && hour === 17) {
      return { start, end, state: "booked", reason: "Trening drużyny osiedlowej" };
    }

    // Free slot (note: facility 1 at 19:00 is free initially and simulates a 409 race on first click).
    if (facility.id === 1 && hour === 19) {
      return {
        start,
        end,
        state: "free",
        reason: "Popularny termin — duże zainteresowanie",
      };
    }

    return { start, end, state: "free" };
  });
}

function getWarsawHour(iso: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Warsaw",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  return Number(parts.find((p) => p.type === "hour")?.value ?? -1);
}

function parsePathnameAndQuery(rawPath: string): { pathname: string; params: URLSearchParams } {
  const [pathname, query = ""] = rawPath.split("?");
  return {
    pathname,
    params: new URLSearchParams(query),
  };
}

function isCreateReservationPayload(body: unknown): body is CreateReservationRequest {
  if (typeof body !== "object" || body === null) return false;
  const candidate = body as Record<string, unknown>;
  return (
    typeof candidate.facility === "number" &&
    typeof candidate.start === "string" &&
    typeof candidate.end === "string"
  );
}

function isLockOpenPayload(body: unknown): body is LockOpenRequest {
  if (typeof body !== "object" || body === null) return false;
  const candidate = body as Record<string, unknown>;
  return typeof candidate.code === "string";
}

export async function handleResidentMock(
  method: string,
  rawPath: string,
  body?: unknown,
): Promise<MockHandlerResult> {
  const { pathname, params } = parsePathnameAndQuery(rawPath);

  // 1. GET /api/facilities/
  if (method === "GET" && pathname === "/api/facilities/") {
    await delay(MOCK_DELAY_MS);
    const state = loadState();
    const list = SEED_FACILITIES.map((f) => computeFacilityWithDynamicStatus(f, state));
    return { handled: true, data: list };
  }

  // 2. GET /api/facilities/{id}/
  const facilityMatch = pathname.match(/^\/api\/facilities\/(\d+)\/$/);
  if (method === "GET" && facilityMatch) {
    await delay(MOCK_DELAY_MS);
    const facilityId = Number(facilityMatch[1]);
    const facility = SEED_FACILITIES.find((f) => f.id === facilityId);
    if (!facility) {
      throw new ApiError(404, "Nie znaleziono obiektu sportowego.");
    }
    const state = loadState();
    return { handled: true, data: computeFacilityWithDynamicStatus(facility, state) };
  }

  // 3. GET /api/facilities/{id}/availability/?date=YYYY-MM-DD
  const availabilityMatch = pathname.match(/^\/api\/facilities\/(\d+)\/availability\/$/);
  if (method === "GET" && availabilityMatch) {
    await delay(MOCK_DELAY_MS);
    const facilityId = Number(availabilityMatch[1]);
    const facility = SEED_FACILITIES.find((f) => f.id === facilityId);
    if (!facility) {
      throw new ApiError(404, "Nie znaleziono obiektu sportowego.");
    }
    const date = params.get("date") ?? getTodayWarsawDate();
    const state = loadState();
    const payload: FacilityAvailability = {
      date,
      slots: buildAvailabilitySlots(facility, date, state),
    };
    return { handled: true, data: payload };
  }

  // 4. GET /api/reservations/mine/
  if (method === "GET" && pathname === "/api/reservations/mine/") {
    await delay(MOCK_DELAY_MS);
    const state = loadState();
    const sorted = [...state.reservations].sort((a, b) => b.id - a.id);
    return { handled: true, data: sorted };
  }

  // 5. POST /api/reservations/
  if (method === "POST" && pathname === "/api/reservations/") {
    await delay(MOCK_DELAY_MS);
    if (!isCreateReservationPayload(body)) {
      throw new ApiError(400, "Nieprawidłowe dane rezerwacji.");
    }
    const facility = SEED_FACILITIES.find((f) => f.id === body.facility);
    if (!facility) {
      throw new ApiError(404, "Wybrany obiekt nie istnieje.");
    }

    const state = loadState();
    const slotKey = `${body.facility}|${body.start}`;

    // Deterministic 409 demo: facility 1 at 19:00 Warsaw time triggers a race conflict.
    if (
      body.facility === 1 &&
      getWarsawHour(body.start) === 19 &&
      !state.conflictTriggeredSlots.includes(slotKey)
    ) {
      state.conflictTriggeredSlots.push(slotKey);
      saveState(state);
      throw new ApiError(409, "Ktoś właśnie zajął ten termin. Wybierz inny.");
    }

    const alreadyTaken =
      state.conflictTriggeredSlots.includes(slotKey) ||
      state.reservations.some(
        (r) =>
          r.facility === body.facility &&
          r.start === body.start &&
          (r.status === "paid" || r.status === "pending"),
      );

    if (alreadyTaken) {
      throw new ApiError(409, "Ten termin jest już zajęty.");
    }

    const durationHours = Math.max(
      1,
      Math.round(
        (new Date(body.end).getTime() - new Date(body.start).getTime()) / (60 * 60 * 1000),
      ),
    );

    const newReservation: Reservation = {
      id: state.nextReservationId++,
      facility: body.facility,
      start: body.start,
      end: body.end,
      status: "pending",
      expires_at: new Date(Date.now() + NEW_HOLD_DURATION_MS).toISOString(),
      price: facility.price_per_hour * durationHours,
    };

    state.reservations.push(newReservation);
    saveState(state);
    return { handled: true, data: newReservation };
  }

  // 6. GET /api/reservations/{id}/
  const reservationMatch = pathname.match(/^\/api\/reservations\/(\d+)\/$/);
  if (method === "GET" && reservationMatch) {
    await delay(MOCK_DELAY_MS);
    const id = Number(reservationMatch[1]);
    const state = loadState();
    const reservation = state.reservations.find((r) => r.id === id);
    if (!reservation) {
      throw new ApiError(404, "Nie znaleziono rezerwacji.");
    }
    return { handled: true, data: { ...reservation } };
  }

  // 7. DELETE /api/reservations/{id}/
  if (method === "DELETE" && reservationMatch) {
    await delay(MOCK_DELAY_MS);
    const id = Number(reservationMatch[1]);
    const state = loadState();
    const reservation = state.reservations.find((r) => r.id === id);
    if (!reservation) {
      throw new ApiError(404, "Nie znaleziono rezerwacji.");
    }
    reservation.status = "cancelled";
    if (state.tickets[id]) {
      state.tickets[id] = { ...state.tickets[id], status: "revoked" };
    }
    saveState(state);
    return { handled: true, data: undefined };
  }

  // 8. POST /api/reservations/{id}/pay/
  const payMatch = pathname.match(/^\/api\/reservations\/(\d+)\/pay\/$/);
  if (method === "POST" && payMatch) {
    await delay(MOCK_DELAY_MS + 140);
    const id = Number(payMatch[1]);
    const state = loadState();
    const reservation = state.reservations.find((r) => r.id === id);
    if (!reservation) {
      throw new ApiError(404, "Nie znaleziono rezerwacji.");
    }
    if (reservation.status === "expired") {
      throw new ApiError(400, "Czas na opłacenie rezerwacji minął. Termin wrócił do puli.");
    }
    if (reservation.status === "cancelled") {
      throw new ApiError(400, "Rezerwacja została wcześniej anulowana.");
    }
    if (reservation.status === "paid") {
      const response: PayReservationResponse = { status: "paid" };
      return { handled: true, data: response };
    }

    reservation.status = "paid";
    if (!state.tickets[id]) {
      const code = generateAccessCode(id);
      state.tickets[id] = {
        code,
        qr_payload: `SPD:${reservation.facility}:${id}:${code}`,
        valid_from: reservation.start,
        valid_until: reservation.end,
        status: "active",
      };
    }
    saveState(state);

    const response: PayReservationResponse = { status: "paid" };
    return { handled: true, data: response };
  }

  // 9. GET /api/reservations/{id}/ticket/
  const ticketMatch = pathname.match(/^\/api\/reservations\/(\d+)\/ticket\/$/);
  if (method === "GET" && ticketMatch) {
    await delay(MOCK_DELAY_MS);
    const id = Number(ticketMatch[1]);
    const state = loadState();
    const reservation = state.reservations.find((r) => r.id === id);
    if (!reservation) {
      throw new ApiError(404, "Nie znaleziono rezerwacji.");
    }
    const ticket = state.tickets[id];
    if (!ticket) {
      throw new ApiError(400, "Bilet będzie dostępny dopiero po opłaceniu rezerwacji.");
    }
    return { handled: true, data: { ...ticket } };
  }

  // 10. POST /api/locks/{facility_id}/open/
  const lockMatch = pathname.match(/^\/api\/locks\/(\d+)\/open\/$/);
  if (method === "POST" && lockMatch) {
    await delay(MOCK_DELAY_MS + 100);
    const facilityId = Number(lockMatch[1]);
    const facility = SEED_FACILITIES.find((f) => f.id === facilityId);
    if (!facility) {
      throw new ApiError(404, "Nie znaleziono zamka dla tego obiektu.");
    }
    if (!isLockOpenPayload(body) || !body.code.trim()) {
      throw new ApiError(400, "Wprowadź kod dostępu.");
    }

    const state = loadState();
    const now = Date.now();
    const entered = body.code.trim().toUpperCase();

    // Filter failed attempts within the last 60s window.
    const recentFailures = (state.failedLockAttempts[facilityId] ?? []).filter(
      (ts) => now - ts < RATE_LIMIT_WINDOW_MS,
    );

    if (entered === "429" || entered === "LIMIT" || recentFailures.length >= RATE_LIMIT_MAX_FAILURES) {
      state.failedLockAttempts[facilityId] = recentFailures;
      saveState(state);
      throw new ApiError(429, "Zbyt wiele prób otwarcia zamka. Odczekaj minutę i spróbuj ponownie.");
    }

    // Match by code OR full QR payload across all tickets.
    const matchedEntry = Object.entries(state.tickets).find(([, ticket]) => {
      return (
        ticket.code.toUpperCase() === entered || ticket.qr_payload.toUpperCase() === entered
      );
    });

    if (matchedEntry) {
      const [reservationIdStr, ticket] = matchedEntry;
      const reservation = state.reservations.find((r) => r.id === Number(reservationIdStr));

      if (reservation && reservation.facility !== facilityId) {
        recentFailures.push(now);
        state.failedLockAttempts[facilityId] = recentFailures;
        saveState(state);
        const denied: LockOpenResponse = {
          result: "denied",
          reason: "Kod dotyczy innego obiektu sportowego.",
        };
        return { handled: true, data: denied };
      }

      if (ticket.status === "revoked") {
        recentFailures.push(now);
        state.failedLockAttempts[facilityId] = recentFailures;
        saveState(state);
        const denied: LockOpenResponse = {
          result: "denied",
          reason: "Kod został unieważniony.",
        };
        return { handled: true, data: denied };
      }

      if (ticket.status === "expired") {
        recentFailures.push(now);
        state.failedLockAttempts[facilityId] = recentFailures;
        saveState(state);
        const denied: LockOpenResponse = {
          result: "denied",
          reason: "Ważność biletu wygasła.",
        };
        return { handled: true, data: denied };
      }

      // Valid active code for this facility -> grant access & clear failed attempts.
      state.failedLockAttempts[facilityId] = [];
      saveState(state);
      const granted: LockOpenResponse = {
        result: "granted",
        reason: "Kod zweryfikowany. Zamek odblokowany.",
      };
      return { handled: true, data: granted };
    }

    // Unknown code -> record failure and deny.
    recentFailures.push(now);
    state.failedLockAttempts[facilityId] = recentFailures;
    saveState(state);
    const denied: LockOpenResponse = {
      result: "denied",
      reason: "Nieprawidłowy lub nieaktywny kod dostępu.",
    };
    return { handled: true, data: denied };
  }

  return { handled: false };
}
