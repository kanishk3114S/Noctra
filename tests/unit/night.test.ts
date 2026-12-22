import { describe, expect, it } from "vitest";

import { formatDuration, minutesBetween, toAxisSpan } from "@/features/sleep/night";
import { parseTimeOfDay } from "@/lib/dates/minutes";

describe("parseTimeOfDay", () => {
  it("reads valid times and rejects the rest", () => {
    expect(parseTimeOfDay("23:30")).toBe(1410);
    expect(parseTimeOfDay("00:00")).toBe(0);
    for (const value of ["", "24:00", "7:30", "12:60", "abc"]) expect(parseTimeOfDay(value)).toBeNull();
  });
});

describe("minutesBetween", () => {
  it("crosses midnight, as in the PRD example", () => {
    expect(minutesBetween(23 * 60 + 30, 7 * 60 + 30)).toBe(480);
  });

  it("handles a night that starts after midnight and equal times", () => {
    expect(minutesBetween(15, 490)).toBe(475);
    expect(minutesBetween(600, 600)).toBe(0);
  });
});

describe("formatDuration", () => {
  it("drops the part that is zero", () => {
    expect(formatDuration(490)).toBe("8h 10m");
    expect(formatDuration(480)).toBe("8h");
    expect(formatDuration(45)).toBe("45m");
    expect(formatDuration(0)).toBe("0m");
  });
});

describe("toAxisSpan", () => {
  it("fills the axis from 6 PM to noon", () => {
    expect(toAxisSpan(18 * 60, 18 * 60)).toEqual({ left: 0, width: 100 });
  });

  it("returns null for nights that run off the axis or have no length", () => {
    expect(toAxisSpan(13 * 60, 60)).toBeNull();
    expect(toAxisSpan(10 * 60, 180)).toBeNull();
    expect(toAxisSpan(23 * 60, 0)).toBeNull();
  });
});
