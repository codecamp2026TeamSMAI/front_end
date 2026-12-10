// [ASSUMED] Mocks for Person B's endpoints: /api/auth/*, /api/school/*, /api/operator/*,
// /api/checkins/ and a fallback for GET /api/facilities/. Shapes follow types/index.ts.
// State is in memory: it resets on page reload.

import { ApiError } from "@/lib/api/errors";
import { getToken } from "@/lib/auth/token";
import type {
  AccessEvent,
  Alert,
  ClosedDate,
  Facility,
  LoginResponse,
  OperatorReservation,
  Restrictions,
  Role,
  SchoolBlock,
  User,
} from "@/types";
import type { MockHandlerResult } from "./index";

// ---------------------------------------------------------------------------
// Users (login with any non-empty password)
// ---------------------------------------------------------------------------

const MOCK_TOKEN_PREFIX = "mock-token:";

const mockUsers: Record<string, User> = {
  mieszkaniec: { id: 1, username: "mieszkaniec", role: "resident", school_id: null },
  szkola: { id: 2, username: "szkola", role: "school_admin", school_id: 1 },
  mosir: { id: 3, username: "mosir", role: "mosir_admin", school_id: null },
};

function currentUser(): User | null {
  const token = getToken();
  if (!token?.startsWith(MOCK_TOKEN_PREFIX)) {
    return null;
  }
  return mockUsers[token.slice(MOCK_TOKEN_PREFIX.length)] ?? null;
}

function requireRole(role: Role): User {
  const user = currentUser();
  if (!user) {
    throw new ApiError(401, "Sesja wygasła. Zaloguj się ponownie.");
  }
  if (user.role !== role) {
    throw new ApiError(403, "Brak uprawnień do tej operacji.");
  }
  return user;
}

// ---------------------------------------------------------------------------
// Facilities (shared IDs; Person A may reuse mockFacilities in mocks/resident.ts)
// ---------------------------------------------------------------------------

export const mockFacilities: Facility[] = [
  {
    id: 1,
    name: "Basen SP nr 24",
    type: "pool",
    address: "ul. Radomska 7, Lublin",
    lat: 51.2465,
    lng: 22.5203,
    price_per_hour: 120,
    status: "free",
    school_name: "Szkoła Podstawowa nr 24",
  },
  {
    id: 2,
    name: "Sala gimnastyczna SP nr 24",
    type: "gym",
    address: "ul. Radomska 7, Lublin",
    lat: 51.2467,
    lng: 22.5207,
    price_per_hour: 80,
    status: "school_hours",
    school_name: "Szkoła Podstawowa nr 24",
  },
  {
    id: 3,
    name: "Orlik przy XXIII LO",
    type: "orlik",
    address: "ul. Wróblewskiego 2, Lublin",
    lat: 51.2581,
    lng: 22.5512,
    price_per_hour: 60,
    status: "booked",
    school_name: "XXIII Liceum Ogólnokształcące",
  },
];

/** facility id -> school id (not part of the public Facility shape). */
const facilitySchool: Record<number, number> = { 1: 1, 2: 1, 3: 2 };

function schoolFacilityIds(user: User): number[] {
  return mockFacilities.filter((f) => facilitySchool[f.id] === user.school_id).map((f) => f.id);
}

// ---------------------------------------------------------------------------
// Time helpers: sample data is generated relative to "now" so date filters show data today.
// ---------------------------------------------------------------------------

function isoAt(dayOffset: number, hourUtc: number, minute = 0): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + dayOffset);
  d.setUTCHours(hourUtc, minute, 0, 0);
  return d.toISOString();
}

function minutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

/** YYYY-MM-DD of an ISO timestamp in Europe/Warsaw. */
function warsawDate(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Warsaw",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

// ---------------------------------------------------------------------------
// In-memory data
// ---------------------------------------------------------------------------

let nextId = 1000;
const newId = () => nextId++;

let blocks: SchoolBlock[] = [
  { id: 1, facility: 1, weekday: 0, start_time: "08:00", end_time: "15:00" },
  { id: 2, facility: 1, weekday: 1, start_time: "08:00", end_time: "15:00" },
  { id: 3, facility: 1, weekday: 2, start_time: "08:00", end_time: "14:30" },
  { id: 4, facility: 2, weekday: 0, start_time: "08:00", end_time: "16:00" },
  { id: 5, facility: 2, weekday: 3, start_time: "09:00", end_time: "13:00" },
  { id: 6, facility: 3, weekday: 4, start_time: "08:00", end_time: "15:00" },
];

let closedDates: ClosedDate[] = [
  { id: 1, facility: 1, date: warsawDate(isoAt(7, 12)), reason: "Dzień otwarty" },
  { id: 2, facility: 2, date: warsawDate(isoAt(14, 12)), reason: "Remont parkietu" },
];

const restrictionsBySchool: Record<number, Restrictions> = {
  1: { min_age: 12, max_group_size: 20 },
  2: {},
};

const reservations: OperatorReservation[] = [
  {
    id: 1,
    facility: 1,
    user: "mieszkaniec",
    start: isoAt(0, 15),
    end: isoAt(0, 16),
    status: "paid",
    price: 120,
  },
  {
    id: 2,
    facility: 3,
    user: "jan.kowalski",
    start: isoAt(0, 16),
    end: isoAt(0, 18),
    status: "pending",
    price: 120,
  },
  {
    id: 3,
    facility: 2,
    user: "anna.nowak",
    start: isoAt(-1, 17),
    end: isoAt(-1, 18),
    status: "expired",
    price: 80,
  },
  {
    id: 4,
    facility: 1,
    user: "piotr.w",
    start: isoAt(1, 16),
    end: isoAt(1, 17),
    status: "cancelled",
    price: 120,
  },
  {
    id: 5,
    facility: 3,
    user: "mieszkaniec",
    start: isoAt(1, 17),
    end: isoAt(1, 19),
    status: "paid",
    price: 120,
  },
  {
    id: 6,
    facility: 2,
    user: "kasia.z",
    start: isoAt(2, 15, 30),
    end: isoAt(2, 16, 30),
    status: "paid",
    price: 80,
  },
];

const accessEvents: AccessEvent[] = [
  {
    id: 1,
    facility: 1,
    code_entered: "482915",
    result: "granted",
    reason: "Kod poprawny",
    timestamp: minutesAgo(3),
  },
  {
    id: 2,
    facility: 3,
    code_entered: "111111",
    result: "denied",
    reason: "Nieprawidłowy kod",
    timestamp: minutesAgo(9),
  },
  {
    id: 3,
    facility: 3,
    code_entered: "111112",
    result: "denied",
    reason: "Nieprawidłowy kod",
    timestamp: minutesAgo(10),
  },
  {
    id: 4,
    facility: 2,
    code_entered: "730164",
    result: "denied",
    reason: "Kod poza godzinami rezerwacji",
    timestamp: minutesAgo(45),
  },
  {
    id: 5,
    facility: 1,
    code_entered: "905532",
    result: "granted",
    reason: "Kod poprawny",
    timestamp: minutesAgo(120),
  },
];

const alerts: Alert[] = [
  { id: 1, facility: 3, type: "wrong_attempts", created_at: minutesAgo(8), resolved: false },
  { id: 2, facility: 1, type: "wrong_attempts", created_at: minutesAgo(60 * 26), resolved: true },
];

// Simulates live lock traffic so the 5 s polling in the access log visibly updates.
const LIVE_EVENT_EVERY_MS = 15_000;
let lastLiveEventAt = Date.now();

function maybeAddLiveEvent(): void {
  if (Date.now() - lastLiveEventAt < LIVE_EVENT_EVERY_MS) return;
  lastLiveEventAt = Date.now();
  const granted = Math.random() < 0.6;
  accessEvents.push({
    id: newId(),
    facility: mockFacilities[Math.floor(Math.random() * mockFacilities.length)].id,
    code_entered: String(Math.floor(100000 + Math.random() * 900000)),
    result: granted ? "granted" : "denied",
    reason: granted ? "Kod poprawny" : "Nieprawidłowy kod",
    timestamp: new Date().toISOString(),
  });
}

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

function asRecord(body: unknown): Record<string, unknown> {
  return typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
}

function badRequest(detail: string): never {
  throw new ApiError(400, detail);
}

function notFound(): never {
  throw new ApiError(404, "Nie znaleziono zasobu.");
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function parseBlockInput(body: unknown): Omit<SchoolBlock, "id"> {
  const b = asRecord(body);
  const facility = Number(b.facility);
  const weekday = Number(b.weekday);
  const start = String(b.start_time ?? "");
  const end = String(b.end_time ?? "");
  if (!Number.isInteger(facility)) badRequest("Wybierz obiekt.");
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6)
    badRequest("Nieprawidłowy dzień tygodnia.");
  if (!TIME_RE.test(start) || !TIME_RE.test(end)) badRequest("Podaj godziny w formacie GG:MM.");
  if (start >= end) badRequest("Godzina rozpoczęcia musi być wcześniejsza niż zakończenia.");
  return { facility, weekday, start_time: start, end_time: end };
}

function assertSchoolOwnsFacility(user: User, facility: number): void {
  if (!schoolFacilityIds(user).includes(facility)) {
    throw new ApiError(403, "Ten obiekt nie należy do Twojej szkoły.");
  }
}

function assertNoOverlap(input: Omit<SchoolBlock, "id">, ignoreId?: number): void {
  const clash = blocks.some(
    (b) =>
      b.id !== ignoreId &&
      b.facility === input.facility &&
      b.weekday === input.weekday &&
      input.start_time < b.end_time &&
      b.start_time < input.end_time,
  );
  if (clash) badRequest("Ten przedział nakłada się na istniejący blok godzin szkolnych.");
}

function optionalPositiveInt(value: unknown, label: string): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) badRequest(`${label}: podaj dodatnią liczbę całkowitą.`);
  return n;
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

const ok = (data: unknown): MockHandlerResult => ({ handled: true, data });

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function handleAdminMock(
  method: string,
  path: string,
  body?: unknown,
): Promise<MockHandlerResult> {
  const url = new URL(path, "http://mock.local");
  const p = url.pathname;
  const q = url.searchParams;

  const isMine =
    p.startsWith("/api/auth/") ||
    p.startsWith("/api/school/") ||
    p.startsWith("/api/operator/") ||
    p === "/api/checkins/" ||
    (p === "/api/facilities/" && method === "GET");
  if (!isMine) {
    return { handled: false };
  }

  await delay(250);

  // Test switch for error states: localStorage.spd_mock_fail = "/api/school/" makes every
  // matching request fail with 500. Remove the key to go back to normal.
  const failPrefix =
    typeof window !== "undefined" ? window.localStorage.getItem("spd_mock_fail") : null;
  if (failPrefix && p.startsWith(failPrefix)) {
    throw new ApiError(500, "Serwer chwilowo nie odpowiada (symulacja). Spróbuj ponownie.");
  }

  // --- auth ---------------------------------------------------------------
  if (p === "/api/auth/login/" && method === "POST") {
    const b = asRecord(body);
    const username = String(b.username ?? "").trim();
    const password = String(b.password ?? "");
    const user = mockUsers[username];
    if (!user || password.length === 0) {
      throw new ApiError(401, "Nieprawidłowy login lub hasło.");
    }
    const response: LoginResponse = { access: `${MOCK_TOKEN_PREFIX}${username}`, user };
    return ok(response);
  }

  if (p === "/api/auth/me/" && method === "GET") {
    const user = currentUser();
    if (!user) throw new ApiError(401, "Sesja wygasła. Zaloguj się ponownie.");
    return ok(user);
  }

  // --- facilities (fallback until the resident mock serves it) -------------
  if (p === "/api/facilities/") {
    const user = currentUser();
    if (user?.role === "school_admin") {
      const ids = schoolFacilityIds(user);
      return ok(mockFacilities.filter((f) => ids.includes(f.id)));
    }
    return ok(mockFacilities);
  }

  // --- school: blocks -----------------------------------------------------
  if (p === "/api/school/blocks/") {
    const user = requireRole("school_admin");
    const allowed = schoolFacilityIds(user);
    if (method === "GET") {
      const facility = q.get("facility");
      return ok(
        blocks
          .filter((b) => allowed.includes(b.facility))
          .filter((b) => !facility || b.facility === Number(facility))
          .sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time)),
      );
    }
    if (method === "POST") {
      const input = parseBlockInput(body);
      assertSchoolOwnsFacility(user, input.facility);
      assertNoOverlap(input);
      const created: SchoolBlock = { id: newId(), ...input };
      blocks.push(created);
      return ok(created);
    }
  }

  const blockMatch = p.match(/^\/api\/school\/blocks\/(\d+)\/$/);
  if (blockMatch) {
    const user = requireRole("school_admin");
    const id = Number(blockMatch[1]);
    const existing = blocks.find((b) => b.id === id);
    if (!existing || !schoolFacilityIds(user).includes(existing.facility)) notFound();
    if (method === "PUT") {
      const input = parseBlockInput(body);
      assertSchoolOwnsFacility(user, input.facility);
      assertNoOverlap(input, id);
      const updated: SchoolBlock = { id, ...input };
      blocks = blocks.map((b) => (b.id === id ? updated : b));
      return ok(updated);
    }
    if (method === "DELETE") {
      blocks = blocks.filter((b) => b.id !== id);
      return ok(undefined);
    }
  }

  // --- school: closed dates -----------------------------------------------
  if (p === "/api/school/closed-dates/") {
    const user = requireRole("school_admin");
    const allowed = schoolFacilityIds(user);
    if (method === "GET") {
      const facility = q.get("facility");
      return ok(
        closedDates
          .filter((c) => allowed.includes(c.facility))
          .filter((c) => !facility || c.facility === Number(facility))
          .sort((a, b) => a.date.localeCompare(b.date)),
      );
    }
    if (method === "POST") {
      const b = asRecord(body);
      const facility = Number(b.facility);
      const date = String(b.date ?? "");
      const reason = String(b.reason ?? "").trim();
      if (!Number.isInteger(facility)) badRequest("Wybierz obiekt.");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) badRequest("Podaj poprawną datę.");
      assertSchoolOwnsFacility(user, facility);
      if (closedDates.some((c) => c.facility === facility && c.date === date)) {
        badRequest("Ten dzień jest już oznaczony jako zamknięty.");
      }
      const created: ClosedDate = { id: newId(), facility, date, reason };
      closedDates.push(created);
      return ok(created);
    }
  }

  const closedMatch = p.match(/^\/api\/school\/closed-dates\/(\d+)\/$/);
  if (closedMatch && method === "DELETE") {
    const user = requireRole("school_admin");
    const id = Number(closedMatch[1]);
    const existing = closedDates.find((c) => c.id === id);
    if (!existing || !schoolFacilityIds(user).includes(existing.facility)) notFound();
    closedDates = closedDates.filter((c) => c.id !== id);
    return ok(undefined);
  }

  // --- school: restrictions -----------------------------------------------
  if (p === "/api/school/restrictions/") {
    const user = requireRole("school_admin");
    const schoolId = user.school_id ?? 0;
    if (method === "GET") {
      return ok(restrictionsBySchool[schoolId] ?? {});
    }
    if (method === "PUT") {
      const b = asRecord(body);
      const next: Restrictions = {};
      const minAge = optionalPositiveInt(b.min_age, "Minimalny wiek");
      const maxGroup = optionalPositiveInt(b.max_group_size, "Maksymalna wielkość grupy");
      if (minAge !== undefined) next.min_age = minAge;
      if (maxGroup !== undefined) next.max_group_size = maxGroup;
      restrictionsBySchool[schoolId] = next;
      return ok(next);
    }
  }

  // --- operator -----------------------------------------------------------
  if (p === "/api/operator/reservations/" && method === "GET") {
    requireRole("mosir_admin");
    const facility = q.get("facility");
    const date = q.get("date");
    const status = q.get("status");
    return ok(
      reservations
        .filter((r) => !facility || r.facility === Number(facility))
        .filter((r) => !date || warsawDate(r.start) === date)
        .filter((r) => !status || r.status === status)
        .sort((a, b) => a.start.localeCompare(b.start)),
    );
  }

  if (p === "/api/operator/access-events/" && method === "GET") {
    requireRole("mosir_admin");
    maybeAddLiveEvent();
    const facility = q.get("facility");
    return ok(
      accessEvents
        .filter((e) => !facility || e.facility === Number(facility))
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    );
  }

  if (p === "/api/operator/alerts/" && method === "GET") {
    requireRole("mosir_admin");
    return ok([...alerts].sort((a, b) => b.created_at.localeCompare(a.created_at)));
  }

  const alertMatch = p.match(/^\/api\/operator\/alerts\/(\d+)\/$/);
  if (alertMatch && method === "PATCH") {
    requireRole("mosir_admin");
    const alert = alerts.find((a) => a.id === Number(alertMatch[1]));
    if (!alert) notFound();
    alert.resolved = asRecord(body).resolved === true;
    return ok(alert);
  }

  const facilityMatch = p.match(/^\/api\/operator\/facilities\/(\d+)\/$/);
  if (facilityMatch && method === "PATCH") {
    requireRole("mosir_admin");
    const facility = mockFacilities.find((f) => f.id === Number(facilityMatch[1]));
    if (!facility) notFound();
    const price = Number(asRecord(body).price_per_hour);
    if (!Number.isFinite(price) || price < 0) badRequest("Podaj poprawną cenę.");
    facility.price_per_hour = price;
    return ok(facility);
  }

  // --- check-ins (multipart body is not inspected by the mock) -------------
  if (p === "/api/checkins/" && method === "POST") {
    if (!currentUser()) throw new ApiError(401, "Sesja wygasła. Zaloguj się ponownie.");
    return ok({ id: newId() });
  }

  throw new ApiError(405, `Metoda ${method} nie jest obsługiwana dla ${p}.`);
}
