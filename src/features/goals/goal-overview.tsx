"use client";

import { useMemo, useRef, useState } from "react";

import { HeatScale } from "@/components/heatmap/heat-scale";
import { Heatmap } from "@/components/heatmap/heatmap";
import { HeatmapControls } from "@/components/heatmap/heatmap-controls";
import { useCalendarUrl } from "@/components/heatmap/use-calendar-url";
import { Panel, PanelHeader, PanelTitle } from "@/components/shared/panel";
import { StatStrip } from "@/components/shared/stat-strip";
import type { Goal } from "@/db/types";
import { periodOf, periodTitle } from "@/lib/dates/calendar-period";
import { useLocalToday } from "@/lib/dates/use-local-today";

import { EntryDialog } from "./entry-dialog";
import { describeTarget, formatAmount, type GoalDay, percentOf, targetOf, toGoalColor } from "./goal";
import { goalStats } from "./goal-stats";
import { QuickLog } from "./quick-log";

type GoalOverviewProps = { goal: Goal; days: readonly GoalDay[] };

const DONE_OR_NOT = [
  { level: 4, label: "Done" },
  { level: 1, label: "Not done" },
  { level: 0, label: "Not recorded" },
] as const;

/** A goal's figures and calendar. Both need the local date, which only the browser knows. */
export function GoalOverview(props: GoalOverviewProps) {
  const today = useLocalToday();
  if (!today) return <div className="min-h-[34rem]" />;
  return (
    <>
      {props.goal.archived_at ? null : (
        <div className="flex">
          <QuickLog goal={props.goal} today={today} value={props.days.find(({ entry_date }) => entry_date === today)?.value ?? null} />
        </div>
      )}
      <StatStrip label="Goal statistics" stats={goalStats(props.goal, props.days, today)} />
      <Panel aria-labelledby="calendar-title">
        <PanelHeader>
          <PanelTitle id="calendar-title">Calendar</PanelTitle>
          <p className="type-label text-muted-foreground">{describeTarget(props.goal)}</p>
        </PanelHeader>
        <GoalCalendar today={today} {...props} />
      </Panel>
    </>
  );
}

function GoalCalendar({ goal, days, today }: GoalOverviewProps & { today: string }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const { view, date, go } = useCalendarUrl(today);
  const target = targetOf(goal);
  const values = useMemo(() => new Map(days.map((day) => [day.entry_date, day.value])), [days]);
  // Stable between renders, so moving the pointer never redraws a year of cells.
  const { format, describe } = useMemo(
    () => ({
      format: (value: number) => formatAmount(goal, value),
      describe: (value: number | null, goalTarget: number) => {
        if (value === null) return ["Not recorded"];
        if (goal.tracking_type === "boolean") return [formatAmount(goal, value)];
        return [`Progress: ${formatAmount(goal, value)}`, `Target: ${formatAmount(goal, goalTarget)}`, `Target achieved: ${value >= goalTarget ? "Yes" : "No"}`];
      },
    }),
    [goal],
  );

  return (
    <div ref={frameRef} data-goal-color={toGoalColor(goal.color)}>
      <HeatmapControls view={view} date={date} today={today} onChange={go} />
      <div className="mt-6 grid grid-cols-1 gap-6 wide:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <Heatmap view={view} date={date} today={today} values={values} target={target} label={`${goal.name}, ${periodTitle(view, date)}`} formatValue={format} describe={describe} onSelect={setSelected} />
          <Summary days={days} period={periodOf(view, date)} today={today} target={target} />
        </div>
        {goal.tracking_type === "boolean" ? <HeatScale title="Each day" steps={DONE_OR_NOT} /> : <HeatScale title="Share of target" />}
      </div>
      <EntryDialog
        goal={goal}
        date={selected}
        isRecorded={selected !== null && values.has(selected)}
        onClose={() => setSelected(null)}
        returnFocus={() => frameRef.current?.querySelector<HTMLElement>(`[data-date="${selected}"]`)?.focus()}
      />
    </div>
  );
}

/** What the visible period adds up to, over recorded days only. */
function Summary({ days, period, today, target }: { days: readonly GoalDay[]; period: { start: string; end: string }; today: string; target: number }) {
  const shown = days.filter(({ entry_date }) => entry_date >= period.start && entry_date <= period.end && entry_date <= today);
  const met = shown.filter(({ value }) => value >= target).length;
  return (
    <p className="type-label mt-4 text-pretty text-muted-foreground tabular-nums">
      {shown.length > 0 ? `Target met on ${met} of ${shown.length} recorded days, ${percentOf(met, shown.length)}%. Pick a day to see or change it.` : "Nothing recorded here yet. Pick a day to add progress."}
    </p>
  );
}
