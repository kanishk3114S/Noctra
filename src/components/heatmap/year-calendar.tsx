import { formatIsoDate } from "@/lib/dates/local-date";
import type { YearGrid } from "@/lib/dates/year-grid";
import { buildYearGrid } from "@/lib/dates/year-grid";
import { cn } from "@/lib/utils";

import { HEAT_CELL } from "./heat-cell";
import type { HeatLevel } from "./heat-level";

const WEEKDAY_LABELS = [
  { label: "Mon", row: 1 },
  { label: "Wed", row: 3 },
  { label: "Fri", row: 5 },
];

const ROWS = "grid grid-rows-[repeat(7,var(--cell))] gap-[3px]";

type YearFrameProps = {
  grid: YearGrid;
  label: string;
  /** One element per day, placed with `gridColumn` and `gridRow`. */
  children: React.ReactNode;
  className?: string;
  /** Lets the keyboard scroll a calendar whose days can't be focused. */
  focusable?: boolean;
};

/** Sunday-to-Saturday week columns under their months. Shared by the drawing and the heatmap. */
export function YearFrame({ grid, label, children, className, focusable = false }: YearFrameProps) {
  const columns = { gridTemplateColumns: `repeat(${grid.columns}, var(--cell))` };
  return (
    <div className={cn("flex gap-2 [--cell:14px]", className)}>
      <div aria-hidden className={cn("type-data mt-5 text-muted-foreground", ROWS)}>
        {WEEKDAY_LABELS.map(({ label: weekday, row }) => (
          <span key={weekday} className="leading-(--cell)" style={{ gridRow: row + 1 }}>
            {weekday}
          </span>
        ))}
      </div>
      <div data-year-scroller role="region" aria-label={label} tabIndex={focusable ? 0 : undefined} className="relative min-w-0 overflow-x-auto px-1 pb-2">
        <div aria-hidden className="type-data grid h-5 gap-[3px] text-muted-foreground" style={columns}>
          {grid.monthColumns.map((column, month) => (
            <span key={month} style={{ gridColumn: `${column + 1} / span 3` }}>
              {formatIsoDate(`${grid.year}-${String(month + 1).padStart(2, "0")}-01`, { month: "short" })}
            </span>
          ))}
        </div>
        <div className={ROWS} style={columns}>
          {children}
        </div>
      </div>
    </div>
  );
}

type YearCalendarProps = {
  year: number;
  label: string;
  /** One level per day, January 1 first. */
  levels: readonly HeatLevel[];
};

/** A year as a still drawing, for the landing page. `Heatmap` is the one people use. */
export function YearCalendar({ year, label, levels }: YearCalendarProps) {
  const grid = buildYearGrid(year);
  return (
    <YearFrame grid={grid} label={label} focusable>
      {grid.days.map((day, index) => (
        <span key={day.date} aria-hidden className={cn("rounded-sm", HEAT_CELL[levels[index]])} style={{ gridColumn: day.column + 1, gridRow: day.row + 1 }} />
      ))}
    </YearFrame>
  );
}
