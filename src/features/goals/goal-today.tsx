"use client";

import { useMemo, useRef, useState } from "react";

import { HEAT_CELL } from "@/components/heatmap/heat-cell";
import { heatLevel } from "@/components/heatmap/heat-level";
import { Panel } from "@/components/shared/panel";
import type { Goal } from "@/db/types";
import { listDates } from "@/lib/dates/calendar-period";
import { addDays, formatIsoDate } from "@/lib/dates/local-date";
import { useLocalToday } from "@/lib/dates/use-local-today";
import { cn } from "@/lib/utils";

import { EntryDialog } from "./entry-dialog";
import { describeTarget, formatAmount, type GoalDay, percentOf, targetOf, toGoalColor } from "./goal";
import { QuickLog } from "./quick-log";

const DAYS = 14;
/** A recorded zero still shows as a line on the ground. */
const LOWEST_BAR = 3;

type GoalTodayProps = { goal: Goal; days: readonly GoalDay[] };

/** Beside a goal's moon: today, the way to log it, and the two weeks behind it. */
export function GoalToday(props: GoalTodayProps) {
  const today = useLocalToday();
  return today ? <Today today={today} {...props} /> : <div className="min-h-96 border bg-surface" />;
}

function Today({ goal, days, today }: GoalTodayProps & { today: string }) {
  const values = useMemo(() => new Map(days.map(({ entry_date, value }) => [entry_date, value])), [days]);
  const target = targetOf(goal);
  return (
    <Panel aria-labelledby="today-title" data-goal-color={toGoalColor(goal.color)}>
      <h2 id="today-title" className="type-heading">
        <time dateTime={today}>{formatIsoDate(today, { weekday: "long", month: "long", day: "numeric" })}</time>
      </h2>
      <p className="type-body mb-5 text-muted-foreground">Today</p>
      {goal.archived_at ? (
        <Amount goal={goal} value={values.get(today) ?? null} />
      ) : (
        <QuickLog goal={goal} today={today} value={values.get(today) ?? null} className="items-end justify-between">
          {(shown) => <Amount goal={goal} value={shown} />}
        </QuickLog>
      )}
      <LastDays goal={goal} today={today} values={values} target={target} />
    </Panel>
  );
}

function Amount({ goal, value }: { goal: Goal; value: number | null }) {
  const target = targetOf(goal);
  const percent = value === null ? 0 : percentOf(value, target);
  return (
    <div className="min-w-0 flex-1 basis-56">
      <p className={cn("type-metric", value === null && "text-muted-foreground")}>{value === null ? "Not recorded" : formatAmount(goal, value)}</p>
      <p className="type-body mt-1 mb-4 text-muted-foreground tabular-nums">
        {describeTarget(goal)}
        {value === null || goal.tracking_type === "boolean" ? null : `, ${percent}% reached`}
      </p>
      <div aria-hidden className="h-3 bg-surface-raised">
        <div className="h-full origin-left bg-heat-4 transition-transform duration-300 ease-out" style={{ transform: `scaleX(${Math.min(percent, 100) / 100})` }} />
      </div>
    </div>
  );
}

/** One bar per day against the target line. Picking one opens that day. */
function LastDays({ goal, today, values, target }: { goal: Goal; today: string; values: ReadonlyMap<string, number>; target: number }) {
  const rowRef = useRef<HTMLUListElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const dates = listDates({ start: addDays(today, 1 - DAYS), end: today });
  // The tallest day fills the height, and the target keeps its true place below it.
  const most = Math.max(target, ...dates.map((date) => values.get(date) ?? 0));
  const isDoneOrNot = goal.tracking_type === "boolean";
  return (
    <div className="mt-8">
      <h3 className="type-label font-semibold">Last {DAYS} days</h3>
      <div className="relative mt-3">
        <ul ref={rowRef} className="grid h-28 grid-cols-14 gap-1 border-b">
          {dates.map((date) => {
            const value = values.get(date) ?? null;
            const amount = value === null ? "Not recorded" : formatAmount(goal, value);
            const name = `${formatIsoDate(date, { weekday: "long", month: "long", day: "numeric" })}. ${amount}`;
            return (
              <li key={date} className="h-full">
                <button
                  type="button"
                  data-date={date}
                  aria-label={name}
                  title={name}
                  onClick={() => setSelected(date)}
                  className="flex size-full items-end transition-colors hover:bg-surface-raised"
                >
                  {value === null ? (
                    <span className="hatched size-full" />
                  ) : (
                    <span className={cn("w-full origin-bottom animate-grow-up", HEAT_CELL[heatLevel(value, target)])} style={{ height: `${Math.max(LOWEST_BAR, (value / most) * 100)}%` }} />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        {isDoneOrNot ? null : <span aria-hidden className="pointer-events-none absolute inset-x-0 border-t border-dashed border-foreground/60" style={{ bottom: `${(target / most) * 100}%` }} />}
      </div>
      <div aria-hidden className="type-data mt-1.5 grid grid-cols-14 gap-1 text-center text-muted-foreground">
        {dates.map((date) => (
          <span key={date} className={date === today ? "font-semibold text-waking" : undefined}>
            {Number(date.slice(8))}
          </span>
        ))}
      </div>
      <EntryDialog
        goal={goal}
        date={selected}
        isRecorded={selected !== null && values.has(selected)}
        onClose={() => setSelected(null)}
        returnFocus={() => rowRef.current?.querySelector<HTMLElement>(`[data-date="${selected}"]`)?.focus()}
      />
    </div>
  );
}
