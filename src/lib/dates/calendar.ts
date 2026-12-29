/**
 * Date-only and timezone helpers.
 *
 * Date-only values (goal dates, due dates, habit completion dates) are stored
 * as `YYYY-MM-DD` strings and represent a calendar day in the user's own
 * timezone. They are never shifted through the runtime's local timezone.
 */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;

export const MS_PER_DAY = 86_400_000;

export function isDateOnly(value: string | null | undefined): value is string {
  if (!value || !DATE_RE.test(value)) return false;
  const date = parseDateOnly(value);
  return formatDateOnly(date) === value;
}

/** Parses `YYYY-MM-DD` into a UTC-midnight Date (safe for calendar math). */
export function parseDateOnly(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

/** Formats a UTC-midnight Date as `YYYY-MM-DD`. */
export function formatDateOnly(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDays(date: string, amount: number): string {
  const parsed = parseDateOnly(date);
  parsed.setUTCDate(parsed.getUTCDate() + amount);
  return formatDateOnly(parsed);
}

/** Whole calendar days from `a` to `b` (positive when `b` is later). */
export function diffDays(a: string, b: string): number {
  return Math.round((parseDateOnly(b).getTime() - parseDateOnly(a).getTime()) / MS_PER_DAY);
}

/** ISO weekday: Monday = 1 ... Sunday = 7. */
export function isoWeekday(date: string): number {
  const day = parseDateOnly(date).getUTCDay();
  return day === 0 ? 7 : day;
}

/** Monday of the week containing `date`. */
export function startOfWeekMonday(date: string): string {
  return addDays(date, -(isoWeekday(date) - 1));
}

/** Every date from `from` to `to` inclusive (empty when from > to). */
export function eachDate(from: string, to: string): string[] {
  const dates: string[] = [];
  let cursor = from;
  let guard = 0;
  while (cursor <= to && guard < 10_000) {
    dates.push(cursor);
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return dates;
}

type ZonedParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

const partsFormatters = new Map<string, Intl.DateTimeFormat>();

function getPartsFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = partsFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    partsFormatters.set(timeZone, formatter);
  }
  return formatter;
}

function getZonedParts(instant: Date, timeZone: string): ZonedParts {
  const parts = getPartsFormatter(timeZone).formatToParts(instant);
  const map: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== "literal") map[part.type] = Number(part.value);
  }
  return {
    year: map.year ?? 0,
    month: map.month ?? 1,
    day: map.day ?? 1,
    hour: map.hour === 24 ? 0 : (map.hour ?? 0),
    minute: map.minute ?? 0,
    second: map.second ?? 0,
  };
}

/** Today's calendar date (`YYYY-MM-DD`) in the given IANA timezone. */
export function getTodayInTimezone(timeZone: string, now: Date = new Date()): string {
  const parts = getZonedParts(now, timeZone);
  return `${String(parts.year).padStart(4, "0")}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
}

/** Hour (0-23) at the given instant in the timezone — used for greetings. */
export function getHourInTimezone(timeZone: string, now: Date = new Date()): number {
  return getZonedParts(now, timeZone).hour;
}

/** Converts an ISO timestamp to the `YYYY-MM-DD` date in the given timezone. */
export function getDateInTimezone(isoTimestamp: string, timeZone: string): string {
  return getTodayInTimezone(timeZone, new Date(isoTimestamp));
}

/** Converts an ISO timestamp to a `HH:MM` wall-clock time in the timezone. */
export function getTimeInTimezone(isoTimestamp: string, timeZone: string): string {
  const parts = getZonedParts(new Date(isoTimestamp), timeZone);
  return `${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`;
}

/** Offset of the timezone at a given instant, in milliseconds (east positive). */
function timezoneOffsetAt(timestampMs: number, timeZone: string): number {
  const parts = getZonedParts(new Date(timestampMs), timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return asUtc - Math.floor(timestampMs / 1000) * 1000;
}

/**
 * Interprets a wall-clock date + time in the user's timezone and returns the
 * corresponding UTC instant. `time` accepts `HH:MM` or `HH:MM:SS`.
 */
export function localDateTimeToUtc(date: string, time: string, timeZone: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const wallAsUtc = Date.UTC(year, month - 1, day, hour, minute, 0);

  let timestamp = wallAsUtc - timezoneOffsetAt(wallAsUtc, timeZone);
  // Second pass corrects for DST transitions between the guess and the instant.
  timestamp = wallAsUtc - timezoneOffsetAt(timestamp, timeZone);
  return new Date(timestamp);
}

/** Converts a UTC instant to a `datetime-local` input value in the timezone. */
export function utcToLocalDateTimeInput(isoTimestamp: string, timeZone: string): string {
  const parts = getZonedParts(new Date(isoTimestamp), timeZone);
  return `${String(parts.year).padStart(4, "0")}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}T${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`;
}

/** Normalises `HH:MM` / `HH:MM:SS` / null into `HH:MM` (or ""). */
export function toTimeInput(value: string | null | undefined): string {
  if (!value) return "";
  const match = TIME_RE.exec(value);
  if (!match) return "";
  return `${match[1]}:${match[2]}`;
}

/** Validates and normalises a Postgres `time` string into `HH:MM`. */
export function normalizeTime(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = TIME_RE.exec(value);
  if (!match) return null;
  return `${match[1]}:${match[2]}`;
}

/** Formats `HH:MM(:SS)` as a friendly 12-hour time, e.g. "8:30 AM". */
export function formatTime12h(value: string | null | undefined): string {
  if (!value) return "";
  const match = TIME_RE.exec(value);
  if (!match) return value;
  const hour24 = Number(match[1]);
  const minute = match[2];
  const suffix = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${minute} ${suffix}`;
}

/** Today's local date as a `Date` suitable for the `day` part of formatting. */
export function formatDateLabel(
  date: string,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" },
  timeZone = "UTC",
): string {
  const parsed = parseDateOnly(date);
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone }).format(parsed);
}

export function formatLongDate(date: string, year = true): string {
  return formatDateLabel(date, {
    weekday: "long",
    month: "long",
    day: "numeric",
    ...(year ? { year: "numeric" } : {}),
  });
}

/** "Today", "Tomorrow", "Yesterday", else a short date (with year if needed). */
export function relativeDayLabel(date: string, today: string): string {
  const delta = diffDays(today, date);
  if (delta === 0) return "Today";
  if (delta === 1) return "Tomorrow";
  if (delta === -1) return "Yesterday";
  const sameYear = date.slice(0, 4) === today.slice(0, 4);
  return formatDateLabel(date, {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

/** Friendly full label for a date relative to today, e.g. "Tomorrow, Dec 27". */
export function dateWithRelativeLabel(date: string, today: string): string {
  const delta = diffDays(today, date);
  const formatted = formatDateLabel(date, {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(date.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }),
  });
  if (delta === 0) return `Today · ${formatted}`;
  if (delta === 1) return `Tomorrow · ${formatted}`;
  if (delta === -1) return `Yesterday · ${formatted}`;
  return formatted;
}

/** Days remaining until a target date relative to today (negative = past). */
export function daysUntil(date: string, today: string): number {
  return diffDays(today, date);
}

/** Human "in 5 days" / "3 days ago" / "today" label. */
export function relativeDaysText(date: string, today: string): string {
  const delta = diffDays(today, date);
  if (delta === 0) return "today";
  if (delta === 1) return "tomorrow";
  if (delta === -1) return "yesterday";
  if (delta > 1) return `in ${delta} days`;
  return `${Math.abs(delta)} days ago`;
}

/** Formats an ISO timestamp for display in the user's timezone. */
export function formatTimestamp(
  isoTimestamp: string,
  timeZone: string,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" },
): string {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone }).format(new Date(isoTimestamp));
}

/** Short "5m ago" style label for notifications. */
export function timeAgo(isoTimestamp: string, now: Date = new Date()): string {
  const diffSeconds = Math.max(0, Math.round((now.getTime() - new Date(isoTimestamp).getTime()) / 1000));
  if (diffSeconds < 60) return "just now";
  const minutes = Math.round(diffSeconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.round(days / 7);
  return `${weeks}w ago`;
}
