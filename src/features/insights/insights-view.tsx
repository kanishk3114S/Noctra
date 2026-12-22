"use client";

import { useMemo } from "react";

import { StatStrip, type Stat } from "@/components/shared/stat-strip";
import { Panel } from "@/components/shared/panel";
import { Button } from "@/components/ui/button";
import type { Goal } from "@/db/types";
import { FormulaCard, type Measure } from "@/features/sleep/formula-card";
import { formatDuration } from "@/features/sleep/night";
import { formatTotal, plural } from "@/features/sleep/year-stats";
import type { Period } from "@/lib/dates/calendar-period";
import { formatClock } from "@/lib/dates/minutes";
import { useLocalToday } from "@/lib/dates/use-local-today";
import { useJson } from "@/lib/http/use-json";

import { compareGoals } from "./goal-insights";
import { GoalsBesideSleep } from "./goals-beside-sleep";
import type { InsightsData } from "./load-insights";
import { RangePicker } from "./range-picker";
import { SleepCharts } from "./sleep-charts";
import { buildColumns, currentStreak, isWeekly, sleepByDate, type SleepInsights, summarizeSleep } from "./sleep-insights";
import { useRangeUrl } from "./use-range-url";

type InsightsViewProps = {
  /** Everything from `loadedFrom` on. Earlier dates load when asked for. */
  data: InsightsData;
  loadedFrom: string;
  goals: readonly Goal[];
  target: number;
};

/** Waits for the browser's date: "the last 30 days" means the person's own days. */
export function InsightsView(props: InsightsViewProps) {
  const today = useLocalToday();
  return today ? <Ranged today={today} {...props} /> : <div className="min-h-[60rem]" />;
}

function Ranged({ data, loadedFrom, goals, target, today }: InsightsViewProps & { today: string }) {
  const { id, period, choose } = useRangeUrl(today);
  const isLoaded = period.start >= loadedFrom;
  const older = useJson<InsightsData>(isLoaded ? null : `/api/insights?from=${period.start}&to=${period.end}`);
  const shown = isLoaded ? data : older.data;
  return (
    <div className="stagger flex flex-col gap-8">
      <RangePicker id={id} period={period} today={today} onChoose={choose} />
      {shown ? (
        <Report key={`${period.start} ${period.end}`} data={shown} period={period} goals={goals} target={target} streak={currentStreak(data.sleep, today, target)} />
      ) : (
        <div role={older.error ? "alert" : "status"} className="type-body grid min-h-80 place-content-center justify-items-center gap-3 border p-4 text-center text-muted-foreground">
          <p>{older.error ?? "Loading these dates"}</p>
          {older.error ? (
            <Button variant="secondary" onClick={older.retry}>
              Try again
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}

function buildStats(summary: SleepInsights | null, streak: number, target: number): Stat[] {
  const durations = summary?.durations;
  return [
    { label: "Average sleep", value: durations ? formatDuration(durations.averageMinutes) : null, basis: summary ? `Median ${formatDuration(summary.median)}` : "Per recorded day" },
    { label: "Target met", value: durations ? `${durations.targetShare}%` : null, basis: durations ? `${durations.onTarget} of ${plural(durations.recorded, "recorded day")}` : `At least ${formatDuration(target)}` },
    { label: "Total sleep", value: durations ? formatTotal(durations.totalMinutes) : null, basis: "Nights and naps" },
    { label: "Longest streak", value: summary ? plural(summary.longestStreak, "day") : null, basis: `On target. Current streak: ${plural(streak, "day")}` },
  ];
}

/** How the figures are worked out, PRD 9.3, with this person's own numbers in them. */
function buildMeasures({ durations, bedtime }: SleepInsights, target: number): Measure[] {
  const { averageMinutes, totalMinutes, recorded, onTarget, targetShare } = durations;
  return [
    { name: "Average", value: formatDuration(averageMinutes), working: `${formatDuration(totalMinutes)} of sleep, shared across ${plural(recorded, "recorded day")}. Days you didn't record never pull it down.` },
    { name: "Target met", value: `${targetShare}%`, working: `${onTarget} of ${plural(recorded, "recorded day")} reached ${formatDuration(target)}.` },
    ...(bedtime
      ? [
          { name: "Bedtime", value: formatClock(bedtime.average), working: "The average of when you fell asleep each night, counted straight through midnight. Naps are left out." },
          { name: "Drift", value: formatDuration(bedtime.spread), working: "How far a bedtime usually lands from your average one. Smaller is steadier." },
        ]
      : []),
  ];
}

type ReportProps = Pick<InsightsViewProps, "data" | "goals" | "target"> & { period: Period; streak: number };

function Report({ data, period, goals, target, streak }: ReportProps) {
  const { start, end } = period;
  // Pointing at a chart redraws it often; the counting only happens when the dates change.
  const { summary, columns, weekly, goalInsights } = useMemo(() => {
    const dates = { start, end };
    return {
      summary: summarizeSleep(data.sleep, dates, target),
      columns: buildColumns(data.sleep, dates),
      weekly: isWeekly(dates),
      goalInsights: compareGoals(goals, data.goalDays, sleepByDate(data.sleep, dates, target), dates),
    };
  }, [data, start, end, goals, target]);

  return (
    <>
      <StatStrip label="Sleep statistics" stats={buildStats(summary, streak, target)} />
      {summary ? (
        <SleepCharts columns={columns} weekly={weekly} target={target} bedtime={summary.bedtime} waking={summary.waking} averageMinutes={summary.durations.averageMinutes} />
      ) : (
        <Panel>
          <p className="type-body text-muted-foreground">No sleep is recorded in these dates. Choose others above.</p>
        </Panel>
      )}
      <GoalsBesideSleep goals={goalInsights} />
      {summary ? <FormulaCard measures={buildMeasures(summary, target)} /> : null}
    </>
  );
}
