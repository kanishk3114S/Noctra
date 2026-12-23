"use client";

import { useId, useMemo, useState } from "react";

import { HeatScale } from "@/components/heatmap/heat-scale";
import { Heatmap } from "@/components/heatmap/heatmap";
import { HeatmapControls } from "@/components/heatmap/heatmap-controls";
import { useCalendarUrl } from "@/components/heatmap/use-calendar-url";
import { Button } from "@/components/ui/button";
import { listDates, periodOf, periodTitle } from "@/lib/dates/calendar-period";
import { useLocalToday } from "@/lib/dates/use-local-today";
import { useJson } from "@/lib/http/use-json";

import { DayDialog, type DayDialogProps } from "./day-dialog";
import { type SleepDay, summarizeDurations } from "./days";
import { formatDuration } from "./night";

type SleepCalendarProps = {
  /** Every recorded day of `firstYear` and later. Earlier years load when opened. */
  days: readonly SleepDay[];
  firstYear: number;
  target: number;
  /** Chosen in settings. Without one, new sleep starts in the device's timezone. */
  timezone?: string | null;
  /** Where earlier years come from. Your own, unless it says otherwise. */
  daysUrl?: string;
  /** Opens a day some other way than for changing it. */
  renderDay?: (day: OpenDay) => React.ReactNode;
};

export type OpenDay = Pick<DayDialogProps, "date" | "minutes" | "onClose" | "returnFocus">;

/** The sleep heatmap, PRD 5.4. Reserves its height until the browser knows the local date. */
export function SleepCalendar(props: SleepCalendarProps) {
  const today = useLocalToday();
  return today ? <Calendar today={today} {...props} /> : <div className="min-h-64" />;
}

function describe(value: number | null, target: number): readonly string[] {
  if (value === null) return ["Not recorded"];
  return [`Sleep: ${formatDuration(value)}`, `Target: ${formatDuration(target)}`, `Target achieved: ${value >= target ? "Yes" : "No"}`];
}

function Calendar({ days, firstYear, target, timezone, daysUrl = "/api/sleep-days", renderDay, today }: SleepCalendarProps & { today: string }) {
  const frameId = useId();
  const [selected, setSelected] = useState<string | null>(null);
  const { view, date, go } = useCalendarUrl(today);
  const year = date.slice(0, 4);
  // `days` is new after every save, which also reads the older year again.
  const older = useJson<SleepDay[]>(Number(year) < firstYear ? `${daysUrl}?year=${year}` : null, days);
  const shown = Number(year) < firstYear ? older.data : days;
  const values = useMemo(() => shown && new Map(shown.map((day) => [day.date, day.minutes])), [shown]);

  const day: OpenDay = {
    date: selected,
    minutes: selected ? (values?.get(selected) ?? null) : null,
    onClose: () => setSelected(null),
    returnFocus: () => document.getElementById(frameId)?.querySelector<HTMLElement>(`[data-date="${selected}"]`)?.focus(),
  };

  return (
    <div id={frameId}>
      <HeatmapControls view={view} date={date} today={today} onChange={go} />
      <div className="mt-6 grid grid-cols-1 gap-6 wide:grid-cols-[minmax(0,1fr)_auto]">
        {values ? (
          <div>
            <Heatmap
              view={view}
              date={date}
              today={today}
              values={values}
              target={target}
              label={`Sleep, ${periodTitle(view, date)}`}
              formatValue={formatDuration}
              describe={describe}
              onSelect={setSelected}
            />
            <Summary period={periodOf(view, date)} today={today} values={values} target={target} canChange={!renderDay} />
          </div>
        ) : (
          <div role={older.error ? "alert" : "status"} className="grid min-h-40 place-items-center border p-4 text-center">
            <div className="type-body text-muted-foreground">
              <p>{older.error ?? `Loading ${year}`}</p>
              {older.error ? (
                <Button variant="secondary" className="mt-3" onClick={older.retry}>
                  Try again
                </Button>
              ) : null}
            </div>
          </div>
        )}
        <HeatScale title="Share of target" />
      </div>
      {renderDay ? renderDay(day) : <DayDialog target={target} timezone={timezone} {...day} />}
    </div>
  );
}

type SummaryProps = { period: { start: string; end: string }; today: string; values: ReadonlyMap<string, number>; target: number; canChange: boolean };

/** What the visible period adds up to, over recorded days only. */
function Summary({ period, today, values, target, canChange }: SummaryProps) {
  const past = listDates({ start: period.start, end: period.end < today ? period.end : today });
  const summary = summarizeDurations(
    past.flatMap((date) => values.get(date) ?? []),
    target,
  );
  return (
    <p className="type-label mt-4 text-pretty text-muted-foreground tabular-nums">
      {summary
        ? `${summary.recorded} of ${past.length} days recorded, ${formatDuration(summary.averageMinutes)} on average. Pick a day to see${canChange ? " or change" : ""} it.`
        : `Nothing recorded here yet.${canChange ? " Pick a day to add sleep." : ""}`}
    </p>
  );
}
