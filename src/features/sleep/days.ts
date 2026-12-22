import { type HeatLevel, heatLevel } from "@/components/heatmap/heat-level";
import type { Period } from "@/lib/dates/calendar-period";
import { addDays } from "@/lib/dates/local-date";
import { buildYearGrid, DAYS_PER_WEEK } from "@/lib/dates/year-grid";

/** A year plus the days its first and last week share with the years beside it. */
export function yearWithEdges(year: string): Period {
  return { start: addDays(`${year}-01-01`, 1 - DAYS_PER_WEEK), end: addDays(`${year}-12-31`, DAYS_PER_WEEK - 1) };
}

/** All sleep that counts toward one date. A date without any has no entry. */
export type SleepDay = { date: string; minutes: number };

const MS_PER_MINUTE = 60_000;

type Span = { start_at: string; end_at: string };

/** Measured between real timestamps, so clock changes are already accounted for. */
export const minutesAsleep = ({ start_at, end_at }: Span) => Math.round((Date.parse(end_at) - Date.parse(start_at)) / MS_PER_MINUTE);

/** Adds up every night and nap per date, oldest date first. */
export function totalByDay(sessions: readonly (Span & { sleep_date: string })[]): SleepDay[] {
  const totals = new Map<string, number>();
  for (const session of sessions) {
    totals.set(session.sleep_date, (totals.get(session.sleep_date) ?? 0) + minutesAsleep(session));
  }
  return [...totals].map(([date, minutes]) => ({ date, minutes })).sort((a, b) => a.date.localeCompare(b.date));
}

export type DurationSummary = {
  recorded: number;
  totalMinutes: number;
  averageMinutes: number;
  onTarget: number;
  /** Whole percent of recorded ones that reached the target. */
  targetShare: number;
};

/**
 * The formulas in PRD 9.3. Only what was recorded counts, so a missing night
 * never drags an average down. Null when nothing is recorded.
 */
export function summarizeDurations(durations: readonly number[], targetMinutes: number): DurationSummary | null {
  if (durations.length === 0) return null;
  const totalMinutes = durations.reduce((sum, duration) => sum + duration, 0);
  const onTarget = durations.filter((duration) => duration >= targetMinutes).length;
  return {
    recorded: durations.length,
    totalMinutes,
    averageMinutes: Math.round(totalMinutes / durations.length),
    onTarget,
    targetShare: Math.round((onTarget / durations.length) * 100),
  };
}

/** The most calendar days in a row that reached the target. A day without a record ends a streak. */
export function bestStreak(days: readonly SleepDay[], targetMinutes: number): number {
  const reached = new Set(days.filter(({ minutes }) => minutes >= targetMinutes).map(({ date }) => date));
  let best = 0;
  for (const first of reached) {
    if (reached.has(addDays(first, -1))) continue;
    let length = 1;
    while (reached.has(addDays(first, length))) length++;
    best = Math.max(best, length);
  }
  return best;
}

export type YearDay = { date: string; minutes: number | null; level: HeatLevel };

/** Every date of a year, January first, with its sleep where there is any. */
export function fillYear(year: number, days: readonly SleepDay[], targetMinutes: number): YearDay[] {
  const recorded = new Map(days.map(({ date, minutes }) => [date, minutes]));
  return buildYearGrid(year).days.map(({ date }) => {
    const minutes = recorded.get(date) ?? null;
    return { date, minutes, level: heatLevel(minutes, targetMinutes) };
  });
}
