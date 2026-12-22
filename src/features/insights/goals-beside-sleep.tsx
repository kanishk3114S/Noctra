import Link from "next/link";

import { Panel, PanelHeader, PanelTitle } from "@/components/shared/panel";
import { toGoalColor } from "@/features/goals/goal";
import { GoalIcon } from "@/features/goals/goal-icon";
import { GoalLink } from "@/features/goals/goal-link";

import type { GoalInsight } from "./goal-insights";

/** How each goal went, and whether it goes differently after a full night. */
export function GoalsBesideSleep({ goals }: { goals: readonly GoalInsight[] }) {
  return (
    <Panel aria-labelledby="goals-title">
      <PanelHeader className="mb-4">
        <div>
          <PanelTitle id="goals-title">Your goals, beside your sleep</PanelTitle>
          <p className="type-body mt-1 max-w-xl text-pretty text-muted-foreground">
            {goals.length === 0
              ? "Goals you track show up here, next to the sleep of the same day."
              : "How often you reached each target on the days you recorded it. Two things happening together doesn't mean one caused the other."}
          </p>
        </div>
      </PanelHeader>
      {goals.length === 0 ? (
        <Link href="/goals" className="type-body underline decoration-input underline-offset-4 hover:decoration-foreground">
          Set up a goal
        </Link>
      ) : (
        <ul>
          {goals.map((insight) => (
            <GoalRow key={insight.goal.id} {...insight} />
          ))}
        </ul>
      )}
    </Panel>
  );
}

function GoalRow({ goal, total, bySleep }: GoalInsight) {
  return (
    <li className="grid items-center gap-x-8 gap-y-3 border-t py-5 last:pb-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex items-center gap-3">
        <GoalIcon goal={goal} />
        <h3 className="type-body min-w-0 font-semibold wrap-anywhere">
          <GoalLink id={goal.id} className="underline decoration-transparent underline-offset-4 transition-colors hover:decoration-foreground">
            {goal.name}
          </GoalLink>
        </h3>
      </div>
      <div data-goal-color={toGoalColor(goal.color)}>
        <p className="type-label text-muted-foreground tabular-nums">
          {total.recorded === 0 ? (
            "Not recorded in these dates"
          ) : (
            <>
              <span className="type-body font-semibold text-foreground">{total.percent}%</span>, {total.met} of {total.recorded} recorded {total.recorded === 1 ? "day" : "days"}
            </>
          )}
        </p>
        <div aria-hidden className={total.recorded === 0 ? "hatched mt-1.5 h-2 border" : "mt-1.5 h-2 bg-heat-0"}>
          <div className="h-full origin-left animate-grow-across bg-heat-4" style={{ width: `${total.percent}%` }} />
        </div>
      </div>
      <p className="type-label text-pretty text-muted-foreground tabular-nums">
        {bySleep ? (
          <>
            <span className="text-foreground">{bySleep.onTarget.percent}%</span> on days you slept enough, <span className="text-foreground">{bySleep.below.percent}%</span> on days you didn&apos;t
          </>
        ) : (
          "Needs 5 recorded days after enough sleep and 5 after less to compare"
        )}
      </p>
    </li>
  );
}
