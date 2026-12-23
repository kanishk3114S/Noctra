"use client";

import { useMemo } from "react";

import type { Goal } from "@/db/types";
import { YearMoon } from "@/features/moon/year-moon";

import { formatAmount, type GoalDay, targetOf, toGoalColor } from "./goal";

/** This year of one goal, in its own colour. */
export function GoalMoon({ goal, days }: { goal: Goal; days: readonly GoalDay[] }) {
  const values = useMemo(() => new Map(days.map(({ entry_date, value }) => [entry_date, value])), [days]);
  const format = useMemo(() => (value: number) => formatAmount(goal, value), [goal]);
  return (
    <div data-goal-color={toGoalColor(goal.color)}>
      {/* Read once from the page, so a new colour needs a new moon. */}
      <YearMoon key={goal.color} values={values} target={targetOf(goal)} subject={goal.name} format={format} />
    </div>
  );
}
