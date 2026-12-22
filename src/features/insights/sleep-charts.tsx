"use client";

import { useMemo, useState } from "react";

import { HEAT_CELL } from "@/components/heatmap/heat-cell";
import { heatLevel } from "@/components/heatmap/heat-level";
import { Panel, PanelTitle } from "@/components/shared/panel";
import { describeAgainstTarget, formatDuration } from "@/features/sleep/night";
import { type ClockAverage, clockOffset } from "@/lib/dates/clock-average";
import { formatIsoDate } from "@/lib/dates/local-date";
import { formatClock, MINUTES_PER_DAY, MINUTES_PER_HOUR } from "@/lib/dates/minutes";
import { cn } from "@/lib/utils";

import { ColumnChart, type Tick } from "./column-chart";
import { type Column, nightLength } from "./sleep-insights";

type SleepChartsProps = {
  columns: readonly Column[];
  weekly: boolean;
  target: number;
  bedtime: ClockAverage | null;
  waking: ClockAverage | null;
  averageMinutes: number;
};

const NO_DATA = "nothing recorded";
const clock = (minutes: number) => formatClock(((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY);

/** When and how long, over the same dates. Pointing at one chart lights the same day in the other. */
export function SleepCharts({ columns, weekly, target, bedtime, waking, averageMinutes }: SleepChartsProps) {
  const [active, setActive] = useState<number | null>(null);
  const shared = { columns, active, onActive: setActive, formatDate: (column: Column) => formatIsoDate(column.start, { month: "short", day: "numeric" }) };
  const name = ({ start }: Column) => (weekly ? `Week of ${formatIsoDate(start, { month: "long", day: "numeric" })}` : formatIsoDate(start, { weekday: "long", month: "long", day: "numeric" }));
  const picked = active === null ? null : columns[active];
  const every = weekly ? "Each column is a week's average. " : "";

  const describeTimes = ({ night, recorded }: Column) => {
    if (night) return `${clock(night.bedtime)} to ${clock(night.waking)}`;
    return recorded > 0 ? "only naps recorded" : NO_DATA;
  };
  const describeLength = ({ minutes, recorded }: Column) =>
    minutes === null ? NO_DATA : `${formatDuration(minutes)}${weekly ? ` on average over ${recorded} ${recorded === 1 ? "day" : "days"}` : ""}. ${describeAgainstTarget(minutes, target)}`;

  return (
    <>
      {bedtime && waking ? (
        <Panel aria-labelledby="times-title">
          <PanelTitle id="times-title">When you sleep</PanelTitle>
          <Readout name={picked && name(picked)} value={picked && describeTimes(picked)}>
            {every}
            <span className="text-bedtime">Blue</span> is falling asleep, <span className="text-waking">orange</span> is waking up. The lines are your averages.
          </Readout>
          <TimesChart {...shared} bedtime={bedtime.average} waking={waking.average} describe={(column) => `${name(column)}: ${describeTimes(column)}`} />
          <dl className="mt-6 grid gap-x-6 gap-y-4 border-t pt-5 sm:grid-cols-3">
            <Fact name="Usually asleep" value={clock(bedtime.average)} />
            <Fact name="Usually awake" value={clock(waking.average)} />
            <Fact name="Bedtime drift" value={formatDuration(bedtime.spread)} />
          </dl>
        </Panel>
      ) : null}
      <Panel aria-labelledby="length-title">
        <PanelTitle id="length-title">How long you sleep</PanelTitle>
        <Readout name={picked && name(picked)} value={picked && describeLength(picked)}>
          {every}
          {describeAgainstTarget(averageMinutes, target)} on average. The dashed line is the target, and naps count.
        </Readout>
        <LengthChart {...shared} target={target} describe={(column) => `${name(column)}: ${describeLength(column)}`} />
      </Panel>
    </>
  );
}

/** One line that names what is being pointed at, and explains the chart the rest of the time. */
function Readout({ name, value, children }: { name: string | null; value: string | null; children: React.ReactNode }) {
  return (
    <p className="type-body mt-1 mb-6 min-h-17 text-pretty text-muted-foreground tabular-nums sm:min-h-11.5">
      {name ? (
        <>
          <span className="text-foreground">{name}</span> {value}
        </>
      ) : (
        children
      )}
    </p>
  );
}

function Fact({ name, value }: { name: string; value: string }) {
  return (
    <div>
      <dt className="type-label text-muted-foreground">{name}</dt>
      <dd className="type-metric mt-1">{value}</dd>
    </div>
  );
}

type ChartProps = Pick<React.ComponentProps<typeof ColumnChart>, "columns" | "active" | "onActive" | "formatDate" | "describe">;

/** Evening at the top and morning below, on a clock that fits every night shown. */
function TimesChart({ bedtime, waking, ...chart }: ChartProps & { bedtime: number; waking: number }) {
  const { columns } = chart;
  const { place, ticks } = useMemo(() => {
    const starts = columns.flatMap(({ night }) => (night ? [clockOffset(night.bedtime, bedtime)] : []));
    const ends = columns.flatMap(({ night }) => (night ? [clockOffset(night.bedtime, bedtime) + nightLength(night)] : []));
    const [first, final] = [bedtime + Math.min(...starts), bedtime + Math.max(...ends)];
    const step = (final - first > 14 * MINUTES_PER_HOUR ? 4 : 2) * MINUTES_PER_HOUR;
    const low = Math.floor(first / step) * step;
    const high = Math.ceil(final / step) * step;
    /** Percent from the top, for minutes after the average bedtime. */
    const toPercent = (offset: number) => ((bedtime + offset - low) / (high - low)) * 100;
    const hours: Tick[] = [];
    for (let time = low; time <= high; time += step) hours.push({ label: clock(time).replace(":00", ""), top: toPercent(time - bedtime) });
    return { place: toPercent, ticks: hours };
  }, [columns, bedtime]);

  const averages = [
    { at: 0, color: "border-bedtime" },
    { at: nightLength({ bedtime, waking }), color: "border-waking" },
  ];
  return (
    <ColumnChart
      {...chart}
      label="When you slept"
      ticks={ticks}
      lines={averages.map(({ at, color }) => (
        <span key={color} aria-hidden className={cn("pointer-events-none absolute inset-x-0 border-t border-dashed opacity-70", color)} style={{ top: `${place(at)}%` }} />
      ))}
    >
      {({ night, recorded }) => {
        // A day with only a nap was recorded, so it stays empty rather than hatched.
        if (!night) return recorded === 0 ? <span className="hatched absolute inset-0 mx-auto max-w-6 opacity-60" /> : null;
        const start = clockOffset(night.bedtime, bedtime);
        const top = place(start);
        return (
          <span className="absolute inset-x-0 mx-auto max-w-6 border-t-3 border-b-3 border-t-bedtime border-b-waking bg-heat-1" style={{ top: `${top}%`, height: `${place(start + nightLength(night)) - top}%` }} />
        );
      }}
    </ColumnChart>
  );
}

const GRID = 4 * MINUTES_PER_HOUR;

/** Bars from zero, lit by the same scale as the calendar. */
function LengthChart({ target, ...chart }: ChartProps & { target: number }) {
  const longest = Math.max(target, ...chart.columns.map(({ minutes }) => minutes ?? 0));
  const high = Math.ceil((longest + 1) / GRID) * GRID;
  const ticks: Tick[] = [];
  for (let minutes = 0; minutes <= high; minutes += GRID) ticks.push({ label: minutes === 0 ? "0" : formatDuration(minutes), top: 100 - (minutes / high) * 100 });
  return (
    <ColumnChart
      {...chart}
      label="How long you slept"
      ticks={ticks}
      lines={<span aria-hidden className="pointer-events-none absolute inset-x-0 border-t border-dashed border-foreground opacity-70" style={{ bottom: `${(target / high) * 100}%` }} />}
    >
      {({ minutes }) =>
        minutes === null ? (
          <span className="hatched absolute inset-x-0 bottom-0 mx-auto h-3 max-w-6" />
        ) : (
          <span className={cn("absolute inset-x-0 bottom-0 mx-auto max-w-6 rounded-t-sm", HEAT_CELL[heatLevel(minutes, target)])} style={{ height: `${(minutes / high) * 100}%` }} />
        )
      }
    </ColumnChart>
  );
}
