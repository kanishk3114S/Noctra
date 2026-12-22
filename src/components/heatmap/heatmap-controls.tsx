"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CALENDAR_VIEWS, type CalendarView, periodOf, periodTitle, shiftPeriod } from "@/lib/dates/calendar-period";
import { cn } from "@/lib/utils";

const VIEW_LABELS: Record<CalendarView, string> = { year: "Year", month: "Month", week: "Week" };
const EARLIEST = "1970-01-01";

type HeatmapControlsProps = {
  view: CalendarView;
  date: string;
  today: string;
  onChange: (next: { view?: CalendarView; date?: string }) => void;
};

/** Year, month or week, and the way back and forward through them. */
export function HeatmapControls({ view, date, today, onChange }: HeatmapControlsProps) {
  const isCurrent = periodOf(view, date).end >= today;
  const isFirst = shiftPeriod(view, date, -1) < EARLIEST;
  // Kept focusable at either end, so the keyboard doesn't lose its place.
  const step = (by: number, isBlocked: boolean) => ({
    variant: "ghost" as const,
    size: "icon" as const,
    "aria-disabled": isBlocked,
    className: "aria-disabled:pointer-events-none aria-disabled:opacity-40",
    onClick: () => {
      if (!isBlocked) onChange({ date: shiftPeriod(view, date, by) });
    },
  });

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="-ml-2.5 flex items-center">
        <Button aria-label={`Previous ${view}`} {...step(-1, isFirst)}>
          <ChevronLeft aria-hidden strokeWidth={1.5} />
        </Button>
        <p aria-live="polite" className="type-body min-w-14 px-1 text-center font-semibold tabular-nums">
          {periodTitle(view, date)}
        </p>
        <Button aria-label={`Next ${view}`} {...step(1, isCurrent)}>
          <ChevronRight aria-hidden strokeWidth={1.5} />
        </Button>
        {isCurrent ? null : (
          <Button variant="ghost" className="px-2.5" onClick={() => onChange({ date: today })}>
            Today
          </Button>
        )}
      </div>
      <div role="group" aria-label="Calendar view" className="flex rounded-md border border-input">
        {CALENDAR_VIEWS.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={view === name}
            onClick={() => onChange({ view: name })}
            className={cn(
              "type-body h-9.5 rounded-[3px] px-3.5 font-semibold text-muted-foreground transition-colors hover:text-foreground pointer-coarse:h-11",
              "aria-pressed:bg-primary aria-pressed:text-primary-foreground",
            )}
          >
            {VIEW_LABELS[name]}
          </button>
        ))}
      </div>
    </div>
  );
}
