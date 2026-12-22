import { describe, expect, it } from "vitest";

import { yearWithEdges } from "@/features/sleep/days";
import { resolveSession } from "@/features/sleep/resolve-session";
import { newSleepOn } from "@/features/sleep/sleep-values";
import { listDates, periodOf, periodTitle, shiftPeriod } from "@/lib/dates/calendar-period";

describe("calendar periods", () => {
  it("covers whole years, months and Sunday-to-Saturday weeks", () => {
    expect(periodOf("year", "2026-12-22")).toEqual({ start: "2026-01-01", end: "2026-12-31" });
    expect(periodOf("month", "2028-02-10")).toEqual({ start: "2028-02-01", end: "2028-02-29" });
    expect(periodOf("month", "2027-02-10").end).toBe("2027-02-28");
    expect(periodOf("month", "2026-12-22").end).toBe("2026-12-31");
    expect(periodOf("week", "2026-12-22")).toEqual({ start: "2026-12-20", end: "2026-12-26" });
    for (const edge of ["2026-12-20", "2026-12-26"]) expect(periodOf("week", edge).start).toBe("2026-12-20");
    expect(periodOf("week", "2027-01-01")).toEqual({ start: "2026-12-27", end: "2027-01-02" });
  });

  it("steps without skipping short months or leap days", () => {
    expect(shiftPeriod("month", "2026-03-31", -1)).toBe("2026-02-28");
    expect(shiftPeriod("month", "2026-01-15", -1)).toBe("2025-12-15");
    expect(shiftPeriod("month", "2026-12-31", 1)).toBe("2027-01-31");
    expect(shiftPeriod("year", "2028-02-29", -1)).toBe("2027-02-28");
    expect(shiftPeriod("week", "2027-01-02", -1)).toBe("2026-12-26");
  });

  it("visits every month exactly once in 24 steps back", () => {
    const seen = new Set<string>();
    let date = "2026-12-31";
    for (let step = 0; step < 24; step++) {
      seen.add(date.slice(0, 7));
      date = shiftPeriod("month", date, -1);
    }
    expect(seen.size).toBe(24);
    expect(date.slice(0, 7)).toBe("2024-12");
  });

  it("names them", () => {
    expect(periodTitle("year", "2026-12-22")).toBe("2026");
    expect(periodTitle("month", "2026-12-22")).toBe("December 2026");
    expect(periodTitle("week", "2026-12-22")).toBe("Dec 20 to Dec 26, 2026");
    expect(periodTitle("week", "2027-01-01")).toBe("Dec 27, 2026 to Jan 2, 2027");
  });

  it("loads enough either side of a year for any week that touches it", () => {
    for (let year = 2020; year < 2034; year++) {
      const { start, end } = yearWithEdges(String(year));
      expect(periodOf("week", `${year}-01-01`).start >= start).toBe(true);
      expect(periodOf("week", `${year}-12-31`).end <= end).toBe(true);
    }
    expect(listDates(periodOf("year", "2028-01-01"))).toHaveLength(366);
  });
});

describe("a new sleep on a chosen day", () => {
  const now = new Date("2026-12-22T05:10:00Z");

  it("starts with a valid night or nap, today included", () => {
    for (const date of ["2026-12-01", "2026-12-22"]) {
      for (const type of ["main", "nap"] as const) {
        const values = newSleepOn(date, type, now, "UTC");
        expect(values).toMatchObject({ sleepDate: date, type });
        expect(resolveSession(values, now).ok, `${date} ${type}`).toBe(true);
      }
    }
    expect(newSleepOn("2026-12-01", "main", now, "UTC")).toMatchObject({ bedtime: "23:00", waking: "07:00" });
    expect(newSleepOn("2026-12-22", "nap", now, "UTC")).toMatchObject({ bedtime: "04:40", waking: "05:10" });
  });
});
