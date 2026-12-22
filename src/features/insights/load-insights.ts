import "server-only";

import { listGoalDays } from "@/features/goals/goals";
import { listSleepRecords } from "@/features/sleep/sessions";

/** Everything the page counts, from one date on, or up to and including another. */
export async function loadInsights(from: string, to?: string) {
  const [sleep, goalDays] = await Promise.all([listSleepRecords(from, to), listGoalDays({ from, to })]);
  return { sleep, goalDays };
}

export type InsightsData = Awaited<ReturnType<typeof loadInsights>>;
