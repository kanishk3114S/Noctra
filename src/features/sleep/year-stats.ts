import type { Stat } from "@/components/shared/stat-strip";
import { MINUTES_PER_HOUR } from "@/lib/dates/minutes";

import { bestStreak, type SleepDay, summarizeDurations } from "./days";
import { formatDuration } from "./night";

export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** Past 100 hours the minutes are noise. */
export function formatTotal(minutes: number): string {
  const hours = minutes / MINUTES_PER_HOUR;
  return hours < 100 ? formatDuration(minutes) : `${Math.round(hours).toLocaleString("en-US")}h`;
}

/** The four dashboard statistics, PRD 5.2, over one year's recorded days. */
export function yearStats(year: number, days: readonly SleepDay[], targetMinutes: number): Stat[] {
  const inYear = days.filter(({ date }) => date.startsWith(`${year}-`));
  const summary = summarizeDurations(
    inYear.map(({ minutes }) => minutes),
    targetMinutes,
  );
  return [
    { label: "Average sleep", value: summary && formatDuration(summary.averageMinutes), basis: `Per recorded day in ${year}` },
    { label: "Target met", value: summary && `${summary.targetShare}%`, basis: summary ? `${summary.onTarget} of ${plural(summary.recorded, "recorded day")}` : "Of recorded days" },
    { label: "Total sleep", value: summary && formatTotal(summary.totalMinutes), basis: `Nights and naps in ${year}` },
    { label: "Best streak", value: summary && plural(bestStreak(inYear, targetMinutes), "day"), basis: `In a row on target in ${year}` },
  ];
}
