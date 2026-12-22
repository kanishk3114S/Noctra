import { HEAT_CELL } from "@/components/heatmap/heat-cell";
import { heatLevel } from "@/components/heatmap/heat-level";
import { listDates, periodOf } from "@/lib/dates/calendar-period";
import { addDays } from "@/lib/dates/local-date";
import { DAYS_PER_WEEK } from "@/lib/dates/year-grid";
import { cn } from "@/lib/utils";

const WEEKS = 12;
/** Enough days to fill the squares for anyone, wherever their week begins and whatever their date is. */
export const RECENT_DAYS = (WEEKS + 1) * DAYS_PER_WEEK;

/** The last weeks of a goal at a glance. Still: the goal's own page has the calendar to use. */
export function RecentWeeks({ values, target, today }: { values: ReadonlyMap<string, number>; target: number; today: string }) {
  const { start, end } = periodOf("week", today);
  const dates = listDates({ start: addDays(start, -(WEEKS - 1) * DAYS_PER_WEEK), end });
  const past = dates.filter((date) => date <= today);
  const recorded = past.filter((date) => values.has(date)).length;
  return (
    <div role="img" aria-label={`${recorded} of the last ${past.length} days recorded`} className="grid w-fit grid-flow-col grid-rows-7 gap-0.5">
      {dates.map((date) => (
        <span key={date} className={cn("size-2 rounded-[1px]", date > today ? "invisible" : HEAT_CELL[heatLevel(values.get(date) ?? null, target)])} />
      ))}
    </div>
  );
}
