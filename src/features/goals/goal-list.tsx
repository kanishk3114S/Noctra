"use client";

import type { Goal } from "@/db/types";
import { useLocalToday } from "@/lib/dates/use-local-today";

import { describeTarget, type GoalDay, targetOf, toGoalColor } from "./goal";
import { GoalIcon } from "./goal-icon";
import { GoalLink } from "./goal-link";
import { QuickLog } from "./quick-log";
import { RecentWeeks } from "./recent-weeks";

/** Roughly what fits on a screen. */
const LOADED_AHEAD = 6;

type GoalListProps = {
  goals: readonly Goal[];
  /** Recorded days of the last weeks, for every goal. */
  days: readonly (GoalDay & { goal_id: string })[];
};

/** Every goal with its last weeks and today's progress, PRD 5.5. */
export function GoalList({ goals, days }: GoalListProps) {
  const today = useLocalToday();
  return (
    <ul className="@container">
      {goals.map((goal, index) => {
        const values = new Map(days.flatMap((day) => (day.goal_id === goal.id ? [[day.entry_date, day.value] as const] : [])));
        return (
          <li key={goal.id} className="grid min-h-28 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 border-t py-4 first:border-t-0 @2xl:gap-x-8 @2xl:grid-cols-[minmax(0,1fr)_auto_18rem]">
            <div className="col-span-2 flex items-center gap-3 @2xl:col-span-1">
              <GoalIcon goal={goal} />
              <div className="min-w-0">
                <h3 className="type-heading wrap-anywhere">
                  <GoalLink id={goal.id} eager={index < LOADED_AHEAD} className="underline decoration-transparent underline-offset-4 transition-colors hover:decoration-foreground">
                    {goal.name}
                  </GoalLink>
                </h3>
                <p className="type-body text-muted-foreground">{describeTarget(goal)}</p>
              </div>
            </div>
            {/* Holds its space until the browser knows the local date. */}
            <div data-goal-color={toGoalColor(goal.color)} className="min-h-17">
              {today ? <RecentWeeks values={values} target={targetOf(goal)} today={today} /> : null}
            </div>
            {today ? <QuickLog goal={goal} today={today} value={values.get(today) ?? null} /> : <div className="min-h-10" />}
          </li>
        );
      })}
    </ul>
  );
}
