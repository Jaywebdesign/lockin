import { describe, expect, it } from "vitest";

import {
  addDays,
  diffDays,
  getHourInTimezone,
  getTodayInTimezone,
  isDateOnly,
  isoWeekday,
  localDateTimeToUtc,
  startOfWeekMonday,
  toTimeInput,
  utcToLocalDateTimeInput,
} from "./calendar";

describe("date-only helpers", () => {
  it("validates real calendar dates", () => {
    expect(isDateOnly("2026-12-26")).toBe(true);
    expect(isDateOnly("2026-02-30")).toBe(false);
    expect(isDateOnly("2026-2-3")).toBe(false);
    expect(isDateOnly(null)).toBe(false);
  });

  it("adds days and diffs across month/year boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(diffDays("2026-12-26", "2027-01-05")).toBe(10);
  });

  it("computes ISO weekdays (Monday=1 .. Sunday=7)", () => {
    expect(isoWeekday("2026-12-21")).toBe(1); // Monday
    expect(isoWeekday("2026-12-26")).toBe(6); // Saturday
    expect(isoWeekday("2026-12-27")).toBe(7); // Sunday
  });

  it("finds the Monday of a week", () => {
    expect(startOfWeekMonday("2026-12-26")).toBe("2026-12-21");
    expect(startOfWeekMonday("2026-12-21")).toBe("2026-12-21");
    expect(startOfWeekMonday("2026-12-27")).toBe("2026-12-21");
  });

  it("normalises Postgres times for input fields", () => {
    expect(toTimeInput("08:30:00")).toBe("08:30");
    expect(toTimeInput("18:05")).toBe("18:05");
    expect(toTimeInput(null)).toBe("");
  });
});

describe("timezone handling", () => {
  it("uses the user's local date, not UTC", () => {
    // 23:30 UTC on Dec 26 is already Dec 27 in Lagos (UTC+1).
    const instant = new Date("2026-12-26T23:30:00.000Z");
    expect(getTodayInTimezone("Africa/Lagos", instant)).toBe("2026-12-27");
    expect(getTodayInTimezone("America/New_York", instant)).toBe("2026-12-26");
    expect(getTodayInTimezone("Asia/Tokyo", instant)).toBe("2026-12-27");
  });

  it("returns local hour for greetings", () => {
    const instant = new Date("2026-12-26T07:15:00.000Z");
    expect(getHourInTimezone("Africa/Lagos", instant)).toBe(8);
    expect(getHourInTimezone("America/New_York", instant)).toBe(2);
  });

  it("converts wall-clock time in a timezone to UTC", () => {
    expect(localDateTimeToUtc("2026-12-26", "08:30", "Africa/Lagos").toISOString()).toBe(
      "2026-12-26T07:30:00.000Z",
    );
    expect(localDateTimeToUtc("2026-12-26", "09:00", "America/New_York").toISOString()).toBe(
      "2026-12-26T14:00:00.000Z",
    );
    expect(localDateTimeToUtc("2026-07-01", "09:00", "America/New_York").toISOString()).toBe(
      "2026-07-01T13:00:00.000Z",
    );
    expect(localDateTimeToUtc("2026-12-26", "09:00", "Asia/Kolkata").toISOString()).toBe(
      "2026-12-26T03:30:00.000Z",
    );
  });

  it("round-trips a UTC instant back to a local datetime input", () => {
    expect(utcToLocalDateTimeInput("2026-12-26T07:30:00.000Z", "Africa/Lagos")).toBe(
      "2026-12-26T08:30",
    );
    expect(utcToLocalDateTimeInput("2026-07-01T13:00:00.000Z", "America/New_York")).toBe(
      "2026-07-01T09:00",
    );
  });
});
