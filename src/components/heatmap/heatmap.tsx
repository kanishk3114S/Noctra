"use client";

import { memo, useMemo, useRef, useState } from "react";

import { type CalendarView, listDates, periodOf, weekdayOf } from "@/lib/dates/calendar-period";
import { addDays, formatIsoDate } from "@/lib/dates/local-date";
import { buildYearGrid, DAYS_PER_WEEK } from "@/lib/dates/year-grid";
import { cn } from "@/lib/utils";

import { HEAT_CELL, HEAT_TEXT } from "./heat-cell";
import { type HeatLevel, heatLevel } from "./heat-level";
import { YearFrame } from "./year-calendar";

/** How many days each arrow key moves. It follows the layout: a year runs down its columns. */
const KEY_STEPS: Record<CalendarView, Record<string, number>> = {
  year: { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -DAYS_PER_WEEK, ArrowRight: DAYS_PER_WEEK },
  month: { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -DAYS_PER_WEEK, ArrowDown: DAYS_PER_WEEK },
  week: { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 },
};

const TIP_WIDTH = 192;

const WEEKDAYS = listDates(periodOf("week", "2026-01-04")).map((date) => formatIsoDate(date, { weekday: "short" }));

export type HeatmapProps = {
  view: CalendarView;
  /** Any date in the period to show, YYYY-MM-DD. */
  date: string;
  /** Outlined. Later dates are drawn but can't be picked. */
  today: string;
  /** Recorded dates only. A date without an entry is untracked, which is not zero. */
  values: ReadonlyMap<string, number>;
  target: number;
  label: string;
  /** The value inside month and week cells. Keep it outside the component, so cells aren't redrawn. */
  formatValue: (value: number) => string;
  /** The lines under the date in the tooltip, also read by screen readers. Same rule. */
  describe: (value: number | null, target: number) => readonly string[];
  onSelect: (date: string) => void;
};

/** One heatmap for everything measured per day against a target, PRD 7. */
export function Heatmap({ view, date, today, values, target, label, formatValue, describe, onSelect }: HeatmapProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [tip, setTip] = useState<{ date: string; left: number; top: number } | null>(null);
  const { start, end } = periodOf(view, date);
  const last = end < today ? end : today;
  const isPickable = (day: string | null) => day !== null && day >= start && day <= last;
  // One stop for the Tab key. The arrow keys move between days from there.
  const tabStop = [focused, date, last].find(isPickable) ?? null;

  const grid = useMemo(() => {
    const toDay = (day: string): DayProps => {
      const value = values.get(day) ?? null;
      return {
        date: day,
        level: heatLevel(value, target),
        text: value === null ? null : formatValue(value),
        label: [formatIsoDate(day, LONG_DATE), ...describe(value, target)].join(". "),
        isToday: day === today,
        isFuture: day > today,
        isTabStop: day === tabStop,
      };
    };
    const dates = view === "year" ? [] : listDates({ start, end });
    if (view === "month") {
      return (
        <div>
          <div aria-hidden className="type-data mb-2 grid grid-cols-7 gap-1 text-center text-muted-foreground sm:gap-1.5 sm:text-left">
            {WEEKDAYS.map((weekday) => (
              <span key={weekday}>{weekday}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {dates.map((day, index) => (
              <MonthDay key={day} {...toDay(day)} column={index === 0 ? weekdayOf(day) + 1 : undefined} />
            ))}
          </div>
        </div>
      );
    }
    if (view === "week") {
      return (
        <div className="grid gap-1.5 lg:grid-cols-7">
          {dates.map((day) => (
            <WeekDay key={day} {...toDay(day)} />
          ))}
        </div>
      );
    }
    const year = buildYearGrid(Number(start.slice(0, 4)));
    return (
      <YearFrame grid={year} label={label} className="pointer-coarse:[--cell:22px]">
        {year.days.map((day) => (
          <YearDay key={day.date} {...toDay(day.date)} column={day.column + 1} row={day.row + 1} isAnchor={day.date === date} />
        ))}
      </YearFrame>
    );
  }, [view, date, start, end, today, values, target, label, formatValue, describe, tabStop]);

  function showTip(cell: HTMLElement) {
    const root = rootRef.current;
    if (!root || !cell.dataset.date) return;
    const [box, frame] = [cell.getBoundingClientRect(), root.getBoundingClientRect()];
    const middle = box.left + box.width / 2 - frame.left;
    const edge = TIP_WIDTH / 2;
    setTip({ date: cell.dataset.date, left: Math.max(edge, Math.min(frame.width - edge, middle)), top: box.top - frame.top });
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") return setTip(null);
    const from = findDay(event.target)?.dataset.date;
    if (!from || event.altKey || event.ctrlKey || event.metaKey) return;
    const step = KEY_STEPS[view][event.key];
    const next = event.key === "Home" ? start : event.key === "End" ? last : step ? addDays(from, step) : null;
    if (next === null) return;
    event.preventDefault();
    if (isPickable(next)) rootRef.current?.querySelector<HTMLElement>(`[data-date="${next}"]`)?.focus();
  }

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={label}
      className="relative"
      onClick={(event) => {
        const day = findDay(event.target)?.dataset.date;
        if (!day) return;
        setTip(null);
        onSelect(day);
      }}
      onKeyDown={onKeyDown}
      onPointerOver={(event) => {
        // A tap opens the day itself, which shows the same facts.
        if (event.pointerType !== "mouse") return;
        const cell = findDay(event.target);
        if (cell) showTip(cell);
        else setTip(null);
      }}
      onPointerLeave={() => setTip(null)}
      onFocus={(event) => {
        const cell = findDay(event.target);
        if (!cell?.dataset.date) return;
        setFocused(cell.dataset.date);
        if (cell.matches(":focus-visible")) showTip(cell);
      }}
      onBlur={() => setTip(null)}
      onScrollCapture={() => {
        const cell = tip && rootRef.current?.querySelector<HTMLElement>(`[data-date="${tip.date}"]`);
        if (cell) showTip(cell);
      }}
    >
      {grid}
      {tip && isPickable(tip.date) ? (
        <div
          aria-hidden
          className="type-label pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+8px)] border border-input bg-surface-raised px-3 py-2 tabular-nums"
          style={{ left: tip.left, top: tip.top, width: TIP_WIDTH }}
        >
          <p className="font-semibold">{formatIsoDate(tip.date, LONG_DATE)}</p>
          {describe(values.get(tip.date) ?? null, target).map((line) => (
            <p key={line} className="text-muted-foreground">
              {line}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}

const LONG_DATE: Intl.DateTimeFormatOptions = { month: "long", day: "numeric", year: "numeric" };

const findDay = (target: EventTarget) => (target instanceof Element ? target.closest<HTMLElement>("button[data-date]") : null);

type DayProps = {
  date: string;
  level: HeatLevel;
  /** Null when nothing is recorded. */
  text: string | null;
  label: string;
  isToday: boolean;
  isFuture: boolean;
  isTabStop: boolean;
};

const TODAY = "outline-2 outline-offset-1 outline-waking";
const PICKABLE = "hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** A day that can be picked, or a quiet blank when it hasn't happened yet. */
function Day({ date, label, isFuture, isTabStop, ...props }: Pick<DayProps, "date" | "label" | "isFuture" | "isTabStop"> & React.ComponentProps<"button">) {
  if (isFuture) return <span aria-hidden className={cn(props.className, "opacity-45")} style={props.style}>{props.children}</span>;
  return <button type="button" data-date={date} aria-label={label} tabIndex={isTabStop ? 0 : -1} {...props} className={cn(PICKABLE, props.className)} />;
}

/** On narrow screens the year overflows, so bring the chosen date to the middle. */
function scrollToMiddle(cell: HTMLElement | null) {
  const scroller = cell?.closest<HTMLElement>("[data-year-scroller]");
  if (cell && scroller) scroller.scrollLeft = cell.offsetLeft - scroller.clientWidth / 2;
}

const YearDay = memo(function YearDay({ date, label, isFuture, isTabStop, level, isToday, column, row, isAnchor }: DayProps & { column: number; row: number; isAnchor: boolean }) {
  const day = { date, label, isFuture, isTabStop };
  return <Day {...day} ref={isAnchor ? scrollToMiddle : undefined} className={cn("rounded-sm", HEAT_CELL[level], isToday && TODAY)} style={{ gridColumn: column, gridRow: row }} />;
});

const MonthDay = memo(function MonthDay({ level, text, isToday, column, ...day }: DayProps & { column?: number }) {
  return (
    <Day
      {...day}
      className={cn(
        "flex h-11 flex-col items-center justify-center rounded-md tabular-nums sm:h-16 sm:items-start sm:justify-between sm:px-2.5 sm:py-2",
        HEAT_CELL[level],
        HEAT_TEXT[level],
        isToday && TODAY,
      )}
      style={{ gridColumnStart: column }}
    >
      <span className="type-data">{Number(day.date.slice(8))}</span>
      {text ? <span className="type-data font-semibold max-sm:hidden">{text}</span> : null}
    </Day>
  );
});

const WeekDay = memo(function WeekDay({ level, text, isToday, ...day }: DayProps) {
  return (
    <Day
      {...day}
      className={cn(
        "flex h-14 items-center justify-between rounded-md px-3 text-left tabular-nums lg:h-40 lg:flex-col lg:items-start lg:px-2.5 lg:py-2.5",
        HEAT_CELL[level],
        HEAT_TEXT[level],
        isToday && TODAY,
      )}
    >
      <span className="type-data flex gap-x-1.5 lg:flex-col">
        <span className="font-semibold">{formatIsoDate(day.date, { weekday: "short" })}</span>
        <span>{formatIsoDate(day.date, { month: "short", day: "numeric" })}</span>
      </span>
      {text ? <span className="type-heading">{text}</span> : day.isFuture ? null : <span className="type-data">Add</span>}
    </Day>
  );
});
