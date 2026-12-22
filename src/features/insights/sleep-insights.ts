import { type DurationSummary, summarizeDurations } from "@/features/sleep/days";
import { listDates, type Period, periodOf } from "@/lib/dates/calendar-period";
import { averageClock, type ClockAverage } from "@/lib/dates/clock-average";
import { MINUTES_PER_DAY } from "@/lib/dates/minutes";
import { currentRun, longestRun } from "@/lib/dates/streaks";

/** One night or nap, with both times as the clock showed them where it was slept. */
export type SleepRecord = { date: string; minutes: number; bedtime: number; waking: number; isNight: boolean };

/** More days than this are shown as weekly averages. */
const MOST_DAILY_COLUMNS = 92;

type NightTimes = Pick<SleepRecord, "bedtime" | "waking">;

/** One step along a chart: a day, or the average of a week. */
export type Column = {
  start: string;
  end: string;
  /** Days with any sleep recorded. */
  recorded: number;
  /** Sleep in a day, naps included. Null when nothing is recorded. */
  minutes: number | null;
  /** Null when only naps, or nothing, are recorded. */
  night: NightTimes | null;
};

export type SleepInsights = {
  durations: DurationSummary;
  median: number;
  longestStreak: number;
  bedtime: ClockAverage | null;
  waking: ClockAverage | null;
};

/** The middle value, or halfway between the middle two. */
export function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

type Day = { minutes: number; night: SleepRecord | null };

/** Adds up each date. Its night is the longest one, for the rare day with two. */
function byDate(records: readonly SleepRecord[], { start, end }: Period): Map<string, Day> {
  const days = new Map<string, Day>();
  for (const record of records) {
    if (record.date < start || record.date > end) continue;
    const day = days.get(record.date) ?? { minutes: 0, night: null };
    const isLongest = record.isNight && record.minutes > (day.night?.minutes ?? 0);
    days.set(record.date, { minutes: day.minutes + record.minutes, night: isLongest ? record : day.night });
  }
  return days;
}

const datesOnTarget = (days: ReadonlyMap<string, Day>, target: number) => new Set([...days].flatMap(([date, { minutes }]) => (minutes >= target ? [date] : [])));

/** The metrics of PRD 9, over recorded days only. Null when nothing is recorded. */
export function summarizeSleep(records: readonly SleepRecord[], period: Period, target: number): SleepInsights | null {
  const days = byDate(records, period);
  const minutes = [...days.values()].map((day) => day.minutes);
  const durations = summarizeDurations(minutes, target);
  if (!durations) return null;
  const nights = [...days.values()].flatMap(({ night }) => night ?? []);
  return {
    durations,
    median: median(minutes),
    longestStreak: longestRun(datesOnTarget(days, target)),
    bedtime: averageClock(nights.map(({ bedtime }) => bedtime)),
    waking: averageClock(nights.map(({ waking }) => waking)),
  };
}

/** Days in a row on target up to today. Last night may not be logged yet, so an empty today doesn't end it. */
export function currentStreak(records: readonly SleepRecord[], today: string, target: number): number {
  const days = byDate(records, { start: "", end: today });
  return currentRun(datesOnTarget(days, target), today, !days.has(today));
}

/** The dates on target, and all recorded ones, for comparing goals with sleep. */
export function sleepByDate(records: readonly SleepRecord[], period: Period, target: number): ReadonlyMap<string, boolean> {
  return new Map([...byDate(records, period)].map(([date, { minutes }]) => [date, minutes >= target]));
}

export function isWeekly(period: Period): boolean {
  return listDates(period).length > MOST_DAILY_COLUMNS;
}

/** Cuts a period into days, or into Sunday-to-Saturday weeks once days would be too thin to see. */
export function buildColumns(records: readonly SleepRecord[], period: Period): Column[] {
  const days = byDate(records, period);
  const weekly = isWeekly(period);
  const groups = new Map<string, string[]>();
  for (const date of listDates(period)) {
    const key = weekly ? periodOf("week", date).start : date;
    groups.set(key, [...(groups.get(key) ?? []), date]);
  }
  return [...groups.values()].map((dates) => {
    const recorded = dates.flatMap((date) => days.get(date) ?? []);
    const nights = recorded.flatMap(({ night }) => night ?? []);
    const bedtime = averageClock(nights.map((night) => night.bedtime));
    const waking = averageClock(nights.map((night) => night.waking));
    return {
      start: dates[0],
      end: dates[dates.length - 1],
      recorded: recorded.length,
      minutes: recorded.length === 0 ? null : Math.round(recorded.reduce((sum, day) => sum + day.minutes, 0) / recorded.length),
      night: bedtime && waking ? { bedtime: bedtime.average, waking: waking.average } : null,
    };
  });
}

/** Clock minutes from falling asleep to waking. */
export const nightLength = ({ bedtime, waking }: NightTimes) => (waking - bedtime + MINUTES_PER_DAY) % MINUTES_PER_DAY;
