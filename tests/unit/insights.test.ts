import { describe, expect, it } from "vitest";

import type { Goal, GoalEntry, SleepSession } from "@/db/types";
import { goalsCsv, sleepCsv } from "@/features/insights/export";
import { compareGoals } from "@/features/insights/goal-insights";
import { periodProblem, presetPeriod } from "@/features/insights/range";
import { buildColumns, currentStreak, isWeekly, median, nightLength, sleepByDate, type SleepRecord, summarizeSleep } from "@/features/insights/sleep-insights";
import { toCsv } from "@/lib/csv";
import { averageClock, clockOffset } from "@/lib/dates/clock-average";
import { addDays } from "@/lib/dates/local-date";

const at = (hour: number, minute = 0) => hour * 60 + minute;
const night = (date: string, bedtime: number, waking: number): SleepRecord => ({ date, bedtime, waking, minutes: nightLength({ bedtime, waking }), isNight: true });
const nap = (date: string, minutes: number): SleepRecord => ({ date, minutes, bedtime: at(14), waking: at(14) + minutes, isNight: false });
const MARCH = { start: "2026-03-01", end: "2026-03-31" };

describe("averaging clock times", () => {
  it("goes straight through midnight", () => {
    expect(averageClock([at(23, 50), at(0, 10)])).toEqual({ average: 0, spread: 10 });
    expect(averageClock([at(23), at(23, 30), at(1)])).toEqual({ average: at(23, 50), spread: 47 });
  });
  it("works for people who sleep by day, and for a single time", () => {
    expect(averageClock([at(9), at(10)])).toEqual({ average: at(9, 30), spread: 30 });
    expect(averageClock([at(6)])).toEqual({ average: at(6), spread: 0 });
    expect(averageClock([])).toBeNull();
  });
  it("measures the short way round", () => {
    expect([clockOffset(at(0, 30), at(23, 30)), clockOffset(at(23, 30), at(0, 30))]).toEqual([60, -60]);
  });
});

describe("ranges", () => {
  it("count both ends", () => {
    expect(presetPeriod("7", "2026-03-04")).toEqual({ start: "2026-02-26", end: "2026-03-04" });
    expect(presetPeriod("year", "2026-03-04")).toEqual({ start: "2026-01-01", end: "2026-03-04" });
    expect(presetPeriod("last-year", "2026-03-04")).toEqual({ start: "2025-01-01", end: "2025-12-31" });
  });
  it("refuse dates that can't be shown", () => {
    const today = "2026-03-04";
    expect(periodProblem({ start: "2026-03-04", end: "2026-03-04" }, today)).toBeNull();
    expect(periodProblem({ start: "2024-03-04", end: "2026-03-04" }, today)).toBeNull();
    for (const [start, end] of [["", today], ["2026-02-30", today], ["2026-03-02", "2026-03-01"], [today, "2026-03-05"], ["2024-03-03", today]]) expect(periodProblem({ start, end }, today), `${start} ${end}`).not.toBeNull();
  });
});

describe("sleep figures", () => {
  const records = [night("2026-03-01", at(23), at(7)), night("2026-03-02", at(0), at(6)), nap("2026-03-02", 120), night("2026-03-04", at(1), at(6)), night("2026-04-01", at(23), at(9))];

  it("follow the PRD's formulas over recorded days", () => {
    const summary = summarizeSleep(records, MARCH, 480);
    expect(summary?.durations).toEqual({ recorded: 3, totalMinutes: 1260, averageMinutes: 420, onTarget: 2, targetShare: 67 });
    expect(summary).toMatchObject({ median: 480, longestStreak: 2, bedtime: { average: at(0) }, waking: { average: at(6, 20) } });
    expect(summarizeSleep(records, { start: "2025-01-01", end: "2025-12-31" }, 480)).toBeNull();
  });
  it("take the middle of an even number of days", () => {
    expect([median([400, 500]), median([300, 480, 900]), median([1])]).toEqual([450, 480, 1]);
  });
  it("keep bedtimes free of naps, even on a day with only a nap", () => {
    expect(summarizeSleep([nap("2026-03-05", 30)], MARCH, 480)).toMatchObject({ bedtime: null, waking: null, durations: { averageMinutes: 30 } });
  });
  it("keep a streak going until today is logged short", () => {
    const run = [night("2026-03-01", at(23), at(7)), night("2026-03-02", at(23), at(7))];
    expect(currentStreak(run, "2026-03-03", 480)).toBe(2);
    expect(currentStreak([...run, night("2026-03-03", at(2), at(7))], "2026-03-03", 480)).toBe(0);
    expect(currentStreak(run, "2026-03-04", 480)).toBe(0);
  });
});

describe("chart columns", () => {
  it("show every day of a short range, and say which are empty", () => {
    const columns = buildColumns([night("2026-03-02", at(23), at(7)), nap("2026-03-03", 20)], { start: "2026-03-01", end: "2026-03-03" });
    expect(columns).toEqual([
      { start: "2026-03-01", end: "2026-03-01", recorded: 0, minutes: null, night: null },
      { start: "2026-03-02", end: "2026-03-02", recorded: 1, minutes: 480, night: { bedtime: at(23), waking: at(7) } },
      { start: "2026-03-03", end: "2026-03-03", recorded: 1, minutes: 20, night: null },
    ]);
  });
  it("average weeks over recorded days once a range is long, cut at both ends", () => {
    const year = { start: "2026-01-01", end: "2026-12-31" };
    expect([isWeekly({ start: "2026-01-01", end: "2026-04-02" }), isWeekly({ start: "2026-01-01", end: "2026-04-03" })]).toEqual([false, true]);
    const columns = buildColumns([night("2026-01-05", at(23, 30), at(7, 30)), night("2026-01-07", at(0, 30), at(6, 30))], year);
    expect(columns).toHaveLength(53);
    expect([columns[0], columns[52]].map(({ start, end }) => [start, end])).toEqual([["2026-01-01", "2026-01-03"], ["2026-12-27", "2026-12-31"]]);
    expect(columns[1]).toMatchObject({ start: "2026-01-04", recorded: 2, minutes: 420, night: { bedtime: 0, waking: at(7) } });
  });
});

const goal: Goal = { id: "g", user_id: "u", name: "Read", description: null, icon: "book", color: "sea", tracking_type: "duration", target_value: 30, unit: null, sort_order: 0, archived_at: null, created_at: "", updated_at: "" };

describe("goals beside sleep", () => {
  const dates = Array.from({ length: 10 }, (_, index) => addDays("2026-03-01", index));
  const sleep = sleepByDate(dates.map((date, index) => night(date, at(23), index < 5 ? at(7) : at(4))), MARCH, 480);
  const days = dates.map((entry_date, index) => ({ goal_id: "g", entry_date, value: index < 4 || index === 9 ? 30 : 10 }));

  it("split a goal by the sleep of the same day", () => {
    expect(compareGoals([goal], days, sleep, MARCH)).toEqual([
      { goal, total: { met: 5, recorded: 10, percent: 50 }, bySleep: { onTarget: { met: 4, recorded: 5, percent: 80 }, below: { met: 1, recorded: 5, percent: 20 } } },
    ]);
  });
  it("don't compare on too few days, and leave out archived goals without any", () => {
    expect(compareGoals([goal], days.slice(1), sleep, MARCH)[0].bySleep).toBeNull();
    const archived = { ...goal, archived_at: "2026-03-01T00:00:00Z" };
    expect(compareGoals([archived], [], sleep, MARCH)).toEqual([]);
    expect(compareGoals([archived], days, sleep, MARCH)).toHaveLength(1);
    expect(compareGoals([goal], [], sleep, MARCH)[0].total).toEqual({ met: 0, recorded: 0, percent: 0 });
  });
});

describe("CSV files", () => {
  it("quote what needs it and never let text run as a formula", () => {
    expect(toCsv(["a", "b"], [['say "hi", ok', -5], ["=1+1", null], ["two\nlines", 0]])).toBe('\uFEFFa,b\r\n"say ""hi"", ok",-5\r\n\'=1+1,\r\n"two\nlines",0\r\n');
  });
  it("write sleep in the timezone it was slept in", () => {
    const session: SleepSession = { id: "s", user_id: "u", sleep_date: "2026-03-10", start_at: "2026-03-09T18:00:00Z", end_at: "2026-03-10T02:00:00Z", timezone: "Asia/Kolkata", session_type: "main", quality: 4, note: "Fine, thanks", created_at: "", updated_at: "" };
    expect(sleepCsv([session]).split("\r\n")[1]).toBe('2026-03-10,Night,2026-03-09 23:30,2026-03-10 07:30,Asia/Kolkata,480,Good,"Fine, thanks"');
  });
  it("write each goal day with its target", () => {
    const entry: GoalEntry = { id: "e", goal_id: "g", user_id: "u", entry_date: "2026-03-10", value: 20, note: null, created_at: "", updated_at: "" };
    expect(goalsCsv([goal], [entry]).split("\r\n")[1]).toBe("2026-03-10,Read,20,30,minutes,No,");
  });
});
