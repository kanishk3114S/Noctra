import { describe, expect, it } from "vitest";

import { addDays, isCalendarDate } from "@/lib/dates/local-date";
import { isTimeZone, toInstant, toLocalTime } from "@/lib/dates/time-zone";

const at = (date: string, minutes: number, zone: string) => toInstant({ date, minutes }, zone)?.toISOString() ?? null;

describe("toInstant", () => {
  it.each([
    ["Asia/Kolkata", "2026-12-21T18:00:00.000Z"],
    ["Asia/Calcutta", "2026-12-21T18:00:00.000Z"],
    ["America/New_York", "2026-12-22T04:30:00.000Z"],
    ["Pacific/Kiritimati", "2026-12-21T09:30:00.000Z"],
    ["Asia/Kathmandu", "2026-12-21T17:45:00.000Z"],
  ])("reads 11:30 PM in %s", (zone, expected) => {
    expect(at("2026-12-21", 23 * 60 + 30, zone)).toBe(expected);
  });

  it("refuses a time the clocks skipped, and takes the first of a time that came twice", () => {
    expect(at("2026-03-08", 150, "America/New_York")).toBeNull();
    expect(at("2026-03-08", 180, "America/New_York")).toBe("2026-03-08T07:00:00.000Z");
    expect(at("2026-11-01", 90, "America/New_York")).toBe("2026-11-01T05:30:00.000Z");
    expect(at("2026-11-01", 120, "America/New_York")).toBe("2026-11-01T07:00:00.000Z");
  });

  it("round-trips every hour around a clock change", () => {
    for (let hour = 0; hour < 72; hour++) {
      const instant = new Date(Date.UTC(2026, 2, 28, hour));
      expect(toInstant(toLocalTime(instant, "Europe/London"), "Europe/London")?.getTime()).toBe(instant.getTime());
    }
  });
});

it("accepts timezone names only", () => {
  for (const name of ["Asia/Calcutta", "Europe/Paris", "UTC"]) expect(isTimeZone(name), name).toBe(true);
  for (const name of ["+05:30", "Mars/Base", "", "-08:00"]) expect(isTimeZone(name), name).toBe(false);
});

it("knows real dates and moves across months and leap days", () => {
  expect(isCalendarDate("2028-02-29")).toBe(true);
  for (const value of ["2027-02-29", "2026-02-31", "2026-13-01", "0026-01-01", "", "2026-1-1"]) expect(isCalendarDate(value), value).toBe(false);
  expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
});
