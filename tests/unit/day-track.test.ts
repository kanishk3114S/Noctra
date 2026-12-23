import { describe, expect, it } from "vitest";

import type { PersonSession, SleepSession } from "@/db/types";
import { groupByDay, placeInWindow, toBlocks, toPersonBlocks, trackWindow, wholeDays } from "@/features/sleep/day-track";
import { newSleepOn } from "@/features/sleep/sleep-values";

const sleep = (id: string, start_at: string, end_at: string, change: Partial<SleepSession> = {}): SleepSession => ({
  id,
  user_id: "u",
  sleep_date: "2026-12-22",
  start_at,
  end_at,
  timezone: "UTC",
  session_type: "main",
  quality: null,
  note: null,
  created_at: start_at,
  updated_at: start_at,
  ...change,
});
const night = sleep("night", "2026-12-21T23:30:00Z", "2026-12-22T03:30:00Z");
const morning = sleep("morning", "2026-12-22T05:00:00Z", "2026-12-22T07:00:00Z", { session_type: "nap" });
const evening = sleep("evening", "2026-12-22T19:15:00Z", "2026-12-22T19:45:00Z", { session_type: "nap" });

describe("a day with several sleeps", () => {
  it("puts them in order from the evening before, with the gaps between", () => {
    expect(toBlocks([evening, morning, night])).toEqual([
      { id: "night", isNap: false, start: -30, end: 210, minutes: 240, gap: null },
      { id: "morning", isNap: true, start: 300, end: 420, minutes: 120, gap: 90 },
      { id: "evening", isNap: true, start: 1155, end: 1185, minutes: 30, gap: 735 },
    ]);
    expect(toBlocks([])).toEqual([]);
  });

  it("reads the same day from clock times alone", () => {
    const person = (id: string, starts: string, ends: string, minutes: number): PersonSession => ({ id, sleep_date: "2026-12-22", session_type: "main", quality: null, note: null, starts, ends, minutes, comment_count: 0 });
    expect(toPersonBlocks([person("a", "2026-12-21T23:30", "2026-12-22T03:30", 240), person("b", "2026-12-22T05:00", "2026-12-22T07:00", 120)])).toMatchObject([
      { start: -30, end: 210, gap: null },
      { start: 300, end: 420, gap: 90 },
    ]);
  });

  it("measures real time when the clocks change, and never lets blocks overlap", () => {
    // New York went back an hour at 2 AM: 1:50 AM came round twice.
    const zone = { timezone: "America/New_York", sleep_date: "2026-11-01" };
    const [first, second] = toBlocks([sleep("a", "2026-11-01T03:00:00Z", "2026-11-01T05:50:00Z", zone), sleep("b", "2026-11-01T06:10:00Z", "2026-11-01T10:10:00Z", zone)]);
    expect(first).toMatchObject({ start: -60, end: 110, minutes: 170 });
    expect(second).toMatchObject({ start: 110, end: 310, minutes: 240, gap: 20 });
  });

  it("keeps 6 PM to noon, and makes the track longer only when it has to", () => {
    expect(trackWindow(toBlocks([night, morning]))).toEqual({ from: -360, to: 720 });
    expect(trackWindow(toBlocks([night, evening]))).toEqual({ from: -360, to: 1260 });
    expect(trackWindow([{ id: "x", isNap: false, start: -500, end: 0, minutes: 500, gap: null }])).toEqual({ from: -540, to: 720 });
    expect(placeInWindow({ from: 0, to: 200 }, 50, 100)).toEqual({ left: "25%", width: "25%" });
  });
});

describe("pages of history", () => {
  const rows = ["22", "22", "21", "20", "20"].map((day) => ({ sleep_date: `2026-12-${day}` }));
  it("group rows by day", () => {
    expect(groupByDay(rows).map(({ date, sessions }) => [date.slice(-2), sessions.length])).toEqual([["22", 2], ["21", 1], ["20", 2]]);
  });
  it("leave a day that may be cut in two for the next page", () => {
    expect(wholeDays(rows, false)).toEqual(rows);
    expect(wholeDays(rows, true)).toEqual(rows.slice(0, 3));
    expect(wholeDays(rows.slice(0, 2), true)).toHaveLength(2);
    expect(wholeDays([], false)).toEqual([]);
  });
});

it("starts another nap after the last sleep of the day, not on top of it", () => {
  const now = new Date("2026-12-23T12:00:00Z");
  const first = newSleepOn("2026-12-22", "nap", now, "UTC");
  const second = newSleepOn("2026-12-22", "nap", now, "UTC", 16 * 60);
  expect(second.bedtime).toBe("17:00");
  expect(first.bedtime < second.bedtime).toBe(true);
});
