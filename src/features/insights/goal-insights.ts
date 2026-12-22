import type { Goal } from "@/db/types";
import { type GoalDay, percentOf, targetOf } from "@/features/goals/goal";
import type { Period } from "@/lib/dates/calendar-period";

export type GoalDayOf = GoalDay & { goal_id: string };

/** Fewer days than this on either side say more about luck than about sleep. */
const FEWEST_TO_COMPARE = 5;

type Share = { met: number; recorded: number; percent: number };

export type GoalInsight = {
  goal: Goal;
  total: Share;
  /** The same goal split by the sleep of that day. Null until both sides have enough days. */
  bySleep: { onTarget: Share; below: Share } | null;
};

function shareOf(goal: Goal, days: readonly GoalDay[]): Share {
  const met = days.filter(({ value }) => value >= targetOf(goal)).length;
  return { met, recorded: days.length, percent: days.length === 0 ? 0 : percentOf(met, days.length) };
}

/** Each goal over the period, next to the night before each of its days. Archived goals show only where they have days. */
export function compareGoals(goals: readonly Goal[], days: readonly GoalDayOf[], sleep: ReadonlyMap<string, boolean>, { start, end }: Period): GoalInsight[] {
  return goals.flatMap((goal) => {
    const own = days.filter(({ goal_id, entry_date }) => goal_id === goal.id && entry_date >= start && entry_date <= end);
    if (goal.archived_at && own.length === 0) return [];
    const onTarget = own.filter(({ entry_date }) => sleep.get(entry_date) === true);
    const below = own.filter(({ entry_date }) => sleep.get(entry_date) === false);
    const isEnough = Math.min(onTarget.length, below.length) >= FEWEST_TO_COMPARE;
    return [{ goal, total: shareOf(goal, own), bySleep: isEnough ? { onTarget: shareOf(goal, onTarget), below: shareOf(goal, below) } : null }];
  });
}
