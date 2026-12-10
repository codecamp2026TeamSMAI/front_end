const TIME_ZONE = "Europe/Warsaw";
const LOCALE = "pl-PL";

const dateFormatter = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const dateLongFormatter = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const isoDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function toDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value);
}

/** Formats an ISO UTC timestamp as DD.MM.YYYY in Europe/Warsaw. */
export function formatDate(iso: string): string {
  const parsed = toDate(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  return dateFormatter.format(parsed);
}

/** Formats an ISO UTC timestamp as e.g. "czw., 10 grudnia 2026" in Europe/Warsaw. */
export function formatDateLong(iso: string): string {
  const parsed = toDate(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  return dateLongFormatter.format(parsed);
}

/** Formats an ISO UTC timestamp as HH:MM in Europe/Warsaw. */
export function formatTime(iso: string): string {
  const parsed = toDate(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  return timeFormatter.format(parsed);
}

/** Formats a start/end ISO pair as "HH:MM–HH:MM" in Europe/Warsaw. */
export function formatTimeRange(startIso: string, endIso: string): string {
  return `${formatTime(startIso)}–${formatTime(endIso)}`;
}

/** Formats a remaining duration in milliseconds for countdown timers. */
export function formatCountdown(ms: number): string {
  const clampedSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(clampedSeconds / 3600);
  const minutes = Math.floor((clampedSeconds % 3600) / 60);
  const seconds = clampedSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

/** Returns today's date string (YYYY-MM-DD) in Europe/Warsaw for <input type="date">. */
export function getTodayWarsawDate(): string {
  return isoDateFormatter.format(new Date());
}

/** Formats a PLN numeric price for Polish UI. */
export function formatPricePln(amount: number): string {
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: "PLN",
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
