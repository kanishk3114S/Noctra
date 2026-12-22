import type { Stat } from "@/components/shared/stat-strip";
import type { Goal } from "@/db/types";
import { currentRun, longestRun } from "@/lib/dates/streaks";

import { formatAmount, type GoalDay, percentOf, targetOf } from "./goal";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/**
 * The figures of PRD 8.3. Only recorded days count toward the share that met the
 * target. Today keeps the streak alive until it is recorded as a miss: there is
 * still time to reach the target.
 */
export function goalStats(goal: Goal, days: readonly GoalDay[], today: string): Stat[] {
  const target = targetOf(goal);
  const past = days.filter(({ entry_date }) => entry_date <= today);
  const met = new Set(past.filter(({ value }) => value >= target).map(({ entry_date }) => entry_date));
  const now = past.find(({ entry_date }) => entry_date === today)?.value ?? null;
  const isTodayOpen = now === null || (now > 0 && now < target);
  const hasDays = past.length > 0;
  return [
    { label: "Today", value: now === null ? null : formatAmount(goal, now), basis: now === null ? "Not recorded yet" : `${percentOf(now, target)}% of the target` },
    { label: "Current streak", value: hasDays ? plural(currentRun(met, today, isTodayOpen), "day") : null, basis: "In a row on target" },
    { label: "Longest streak", value: hasDays ? plural(longestRun(met), "day") : null, basis: "Since you started" },
    { label: "Target met", value: hasDays ? `${percentOf(met.size, past.length)}%` : null, basis: hasDays ? `${met.size} of ${plural(past.length, "recorded day")}` : "Of recorded days" },
  ];
}
