import { describe, expect, it } from "vitest";

import { fillYear } from "@/features/moon/fill-year";
import { bestStreak, summarizeDurations, totalByDay } from "@/features/sleep/days";
import { resolveSession } from "@/features/sleep/resolve-session";
import { sleepInputSchema } from "@/features/sleep/schema";
import { lastNight, toValues } from "@/features/sleep/sleep-values";
import { yearStats } from "@/features/sleep/year-stats";
import { isSameOrigin } from "@/lib/http/same-origin";

const NOW = new Date("2026-12-22T12:00:00Z");
const night = { sleepDate: "2026-12-22", bedtime: "23:30", waking: "07:30", timezone: "UTC" };

describe("resolveSession", () => {
  it("puts bedtime on the evening before, or the same day after midnight", () => {
    expect(resolveSession(night, NOW)).toMatchObject({ ok: true, minutes: 480, startAt: new Date("2026-12-21T23:30Z"), endAt: new Date("2026-12-22T07:30Z") });
    expect(resolveSession({ ...night, bedtime: "00:30" }, NOW)).toMatchObject({ minutes: 420, startAt: new Date("2026-12-22T00:30Z") });
  });

  it("measures real time across clock changes", () => {
    const newYork = { bedtime: "23:00", waking: "07:00", timezone: "America/New_York" };
    expect(resolveSession({ ...newYork, sleepDate: "2026-03-08" }, NOW)).toMatchObject({ minutes: 420 });
    expect(resolveSession({ ...newYork, sleepDate: "2026-11-01" }, NOW)).toMatchObject({ minutes: 540 });
  });

  it.each([
    [{ waking: "23:30" }, "waking"],
    [{ bedtime: "" }, "bedtime"],
    [{ waking: "25:00" }, "waking"],
    [{ sleepDate: "2026-02-30" }, "sleepDate"],
    [{ waking: "12:30" }, "waking"],
    [{ sleepDate: "2026-12-23" }, "waking"],
    [{ sleepDate: "2026-03-08", bedtime: "02:30", timezone: "America/New_York" }, "bedtime"],
    [{ sleepDate: "2026-11-01", bedtime: "07:31", waking: "07:30", timezone: "America/New_York" }, "waking"],
  ])("explains %j", (change, field) => {
    const result = resolveSession({ ...night, ...change }, NOW);
    expect(result).toMatchObject({ ok: false, field });
    expect(result.ok ? "" : result.message).toMatch(/\.$/);
  });
});

describe("form values", () => {
  it("starts with last night, and never in the future", () => {
    expect(lastNight(NOW, "UTC")).toMatchObject({ sleepDate: "2026-12-22", bedtime: "23:00", waking: "07:00" });
    const early = new Date("2026-12-22T04:10:00Z");
    expect(lastNight(early, "UTC").waking).toBe("04:10");
    expect(resolveSession(lastNight(early, "UTC"), early).ok).toBe(true);
  });

  it("opens a saved sleep as it was typed, in its own timezone", () => {
    const values = { ...night, timezone: "Asia/Kolkata", type: "main" as const, quality: 4, note: "" };
    const times = resolveSession(values, NOW);
    if (!times.ok) throw new Error(times.message);
    const saved = { id: "", user_id: "", created_at: "", updated_at: "", sleep_date: values.sleepDate, start_at: times.startAt.toISOString(), end_at: times.endAt.toISOString(), timezone: values.timezone, session_type: values.type, quality: 4, note: null };
    expect(toValues(saved)).toEqual(values);
  });

  it("rejects anything the form can't send", () => {
    const valid = { ...night, type: "main", quality: null, note: "  " };
    expect(sleepInputSchema.parse(valid)).toMatchObject({ note: null });
    for (const bad of [{ type: "coma" }, { quality: 6 }, { quality: 2.5 }, { timezone: "+05:30" }, { note: "x".repeat(2001) }, { user_id: "someone-else" }]) {
      expect(sleepInputSchema.safeParse({ ...valid, ...bad }).success, JSON.stringify(bad).slice(0, 40)).toBe(false);
    }
  });
});

describe("daily totals", () => {
  it("adds a nap to the night of the same date", () => {
    expect(
      totalByDay([
        { sleep_date: "2026-12-22", start_at: "2026-12-21T23:30:00+00:00", end_at: "2026-12-22T05:30:00+00:00" },
        { sleep_date: "2026-12-21", start_at: "2026-12-20T23:30:00+00:00", end_at: "2026-12-21T07:30:00+00:00" },
        { sleep_date: "2026-12-22", start_at: "2026-12-22T13:00:00+00:00", end_at: "2026-12-22T14:30:00+00:00" },
      ]),
    ).toEqual([
      { date: "2026-12-21", minutes: 480 },
      { date: "2026-12-22", minutes: 450 },
    ]);
  });

  it("ends a streak on a missed target and on an unrecorded day, not on a new month", () => {
    const day = (date: string, minutes = 480) => ({ date, minutes });
    expect(bestStreak([day("2026-01-30"), day("2026-01-31"), day("2026-02-01"), day("2026-02-02", 479), day("2026-02-03")], 480)).toBe(3);
    expect(bestStreak([day("2026-02-01"), day("2026-02-03")], 480)).toBe(1);
    expect(bestStreak([day("2026-02-01", 60)], 480)).toBe(0);
  });

  it("keeps missing days out of averages and at level 0", () => {
    expect(summarizeDurations([], 480)).toBeNull();
    const year = fillYear(2028, new Map([["2028-02-29", 480]]), 480);
    expect(year).toHaveLength(366);
    expect(year.filter(({ level }) => level > 0)).toEqual([{ date: "2028-02-29", value: 480, level: 4 }]);
  });

  it("counts only the given year", () => {
    const days = [
      { date: "2025-12-31", minutes: 60 },
      { date: "2026-01-01", minutes: 480 },
      { date: "2026-01-02", minutes: 420 },
    ];
    expect(yearStats(2026, days, 480).map(({ value }) => value)).toEqual(["7h 30m", "50%", "15h", "1 day"]);
    expect(yearStats(2027, days, 480).map(({ value }) => value)).toEqual([null, null, null, null]);
  });
});

it("accepts changes from our own origin only", () => {
  const from = (origin?: string) => isSameOrigin(new Request("http://localhost:3000/api", { headers: { host: "localhost:3000", ...(origin ? { origin } : {}) } }));
  expect(from("http://localhost:3000")).toBe(true);
  for (const origin of ["https://evil.example", "http://localhost:3001", "null", undefined]) expect(from(origin), String(origin)).toBe(false);
});
