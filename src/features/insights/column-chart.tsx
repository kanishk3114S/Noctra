"use client";

import { cn } from "@/lib/utils";

import type { Column } from "./sleep-insights";

export type Tick = { label: string; /** Percent from the top of the plot. */ top: number };

type ColumnChartProps = {
  label: string;
  columns: readonly Column[];
  /** Shared by the charts on the page, so one day lights up in all of them. */
  active: number | null;
  onActive: (index: number | null) => void;
  ticks: readonly Tick[];
  /** A column in words: its dates and its values. */
  describe: (column: Column) => string;
  /** The marks of one column, placed by percent inside it. */
  children: (column: Column) => React.ReactNode;
  /** Lines across the whole plot. */
  lines?: React.ReactNode;
  formatDate: (column: Column) => string;
};

const MOST_DATES = 4;

/** Up to four evenly spaced columns to put a date under. */
function datedColumns(count: number): number[] {
  const shown = Math.min(count, MOST_DATES);
  return shown < 2 ? [0] : Array.from({ length: shown }, (_, step) => Math.round((step * (count - 1)) / (shown - 1)));
}

/**
 * The frame both sleep charts share. The whole plot answers the pointer, so a
 * thin column is as easy to pick as a wide one. For the keyboard it is a slider:
 * the arrow keys walk through the columns and each one is read out.
 */
export function ColumnChart({ label, columns, active, onActive, ticks, describe, children, lines, formatDate }: ColumnChartProps) {
  const last = columns.length - 1;
  const current = active ?? last;

  function onKeyDown(event: React.KeyboardEvent) {
    const next = { ArrowLeft: current - 1, ArrowDown: current - 1, ArrowRight: current + 1, ArrowUp: current + 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    onActive(Math.min(last, Math.max(0, next)));
  }

  function pick(event: React.PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - box.left) / box.width) * columns.length);
    onActive(Math.min(last, Math.max(0, index)));
  }

  return (
    <div className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-2 sm:grid-cols-[3.25rem_minmax(0,1fr)]">
      <div aria-hidden className="relative">
        {ticks.map((tick) => (
          <span key={tick.top} className="type-data absolute right-0 -translate-y-1/2 whitespace-nowrap text-muted-foreground" style={{ top: `${tick.top}%` }}>
            {tick.label}
          </span>
        ))}
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={current}
        aria-valuetext={describe(columns[current])}
        onKeyDown={onKeyDown}
        onFocus={(event) => event.currentTarget.matches(":focus-visible") && onActive(current)}
        onBlur={() => onActive(null)}
        onPointerDown={pick}
        onPointerMove={pick}
        onPointerLeave={(event) => event.pointerType === "mouse" && onActive(null)}
        className="relative h-56 touch-pan-y outline-offset-4 sm:h-64"
      >
        {ticks.map(({ top }) => (
          <span key={top} aria-hidden className="absolute inset-x-0 border-t" style={{ top: `${top}%` }} />
        ))}
        <div aria-hidden className={cn("absolute inset-0 grid origin-bottom animate-grow-up auto-cols-fr grid-flow-col", columns.length > 45 ? "gap-px" : "gap-0.5 sm:gap-1")}>
          {columns.map((column, index) => (
            <div key={column.start} className={cn("relative min-w-0 transition-opacity", active === index && "bg-surface-raised", active !== null && active !== index && "opacity-45")}>
              {children(column)}
            </div>
          ))}
        </div>
        {lines}
      </div>
      <div aria-hidden className="relative col-start-2 mt-2 h-5">
        {datedColumns(columns.length).map((index, step, all) => (
          <span
            key={index}
            className={cn("type-data absolute whitespace-nowrap text-muted-foreground", step === 0 ? "" : step === all.length - 1 ? "-translate-x-full" : "-translate-x-1/2")}
            style={{ left: `${step === 0 ? 0 : step === all.length - 1 ? 100 : ((index + 0.5) / columns.length) * 100}%` }}
          >
            {formatDate(columns[index])}
          </span>
        ))}
      </div>
    </div>
  );
}
