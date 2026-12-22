import { formatIsoDate } from "@/lib/dates/local-date";
import { buildYearGrid } from "@/lib/dates/year-grid";
import { cn } from "@/lib/utils";

const WEEKDAY_LABELS = [
  { label: "Mon", row: 1 },
  { label: "Wed", row: 3 },
  { label: "Fri", row: 5 },
];

/** On narrow screens the year overflows, so start the scroll at today. */
function scrollToToday(cell: HTMLSpanElement | null) {
  const scroller = cell?.closest<HTMLElement>("[data-year-scroller]");
  if (cell && scroller) scroller.scrollLeft = cell.offsetLeft - scroller.clientWidth / 2;
}

type YearCalendarProps = {
  /** YYYY-MM-DD. Sets the year shown and the outlined day. */
  today: string;
  label: string;
};

/**
 * The year as Sunday-to-Saturday week columns. This is the calendar only: the
 * heatmap engine will add values, tooltips and selection on this same grid.
 */
export function YearCalendar({ today, label }: YearCalendarProps) {
  const grid = buildYearGrid(Number(today.slice(0, 4)));
  const columns = { gridTemplateColumns: `repeat(${grid.columns}, 13px)` };

  return (
    <div className="flex gap-2">
      <div aria-hidden className="type-data mt-5 grid grid-rows-[repeat(7,13px)] gap-[3px] text-muted-foreground">
        {WEEKDAY_LABELS.map(({ label: weekday, row }) => (
          <span key={weekday} className="leading-[13px]" style={{ gridRow: row + 1 }}>
            {weekday}
          </span>
        ))}
      </div>
      <div data-year-scroller role="region" aria-label={label} tabIndex={0} className="relative min-w-0 overflow-x-auto pr-1 pb-2">
        <div aria-hidden className="type-data grid h-5 gap-[3px] text-muted-foreground" style={columns}>
          {grid.monthColumns.map((column, month) => (
            <span key={month} style={{ gridColumn: `${column + 1} / span 3` }}>
              {formatIsoDate(`${grid.year}-${String(month + 1).padStart(2, "0")}-01`, { month: "short" })}
            </span>
          ))}
        </div>
        <div aria-hidden className="grid grid-rows-[repeat(7,13px)] gap-[3px]" style={columns}>
          {grid.days.map((day) => {
            const isToday = day.date === today;
            return (
              <span
                key={day.date}
                ref={isToday ? scrollToToday : undefined}
                className={cn("rounded-[3px] bg-heat-0", isToday && "outline-2 outline-foreground")}
                style={{ gridColumn: day.column + 1, gridRow: day.row + 1 }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
