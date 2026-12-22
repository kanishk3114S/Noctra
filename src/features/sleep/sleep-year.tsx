"use client";

import { YearCalendar } from "@/components/heatmap/year-calendar";
import { useLocalToday } from "@/lib/dates/use-local-today";

/** Reserves the calendar's height until the browser knows the local date. */
export function SleepYear() {
  const today = useLocalToday();
  return (
    <div className="min-h-[137px]">
      {today ? <YearCalendar today={today} label={`Sleep in ${today.slice(0, 4)}. No nights recorded.`} /> : null}
    </div>
  );
}
