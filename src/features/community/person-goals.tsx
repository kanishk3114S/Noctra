"use client";

import type { PersonGoal } from "@/db/types";
import { describeTarget, targetOf, toGoalColor } from "@/features/goals/goal";
import { GoalIcon } from "@/features/goals/goal-icon";
import { RecentWeeks } from "@/features/goals/recent-weeks";
import { useLocalToday } from "@/lib/dates/use-local-today";

/** Goals someone shares, with their last weeks. */
export function PersonGoals({ goals }: { goals: readonly PersonGoal[] }) {
  const today = useLocalToday();
  return (
    <ul className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
      {goals.map((goal) => (
        <li key={goal.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t py-4">
          <div className="flex min-w-0 items-center gap-3">
            <GoalIcon goal={goal} />
            <div className="min-w-0">
              <h3 className="type-heading wrap-anywhere">{goal.name}</h3>
              <p className="type-body text-muted-foreground">{describeTarget(goal)}</p>
            </div>
          </div>
          <div data-goal-color={toGoalColor(goal.color)} className="min-h-17">
            {today ? <RecentWeeks values={new Map(goal.days.map(({ entry_date, value }) => [entry_date, value]))} target={targetOf(goal)} today={today} /> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
