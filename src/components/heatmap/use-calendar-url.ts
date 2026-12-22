"use client";

import { usePathname, useSearchParams } from "next/navigation";

import { CALENDAR_VIEWS, type CalendarView } from "@/lib/dates/calendar-period";
import { isCalendarDate } from "@/lib/dates/local-date";

/** Keeps the view and date in the address, so a reload or a shared link opens the same place. */
export function useCalendarUrl(today: string) {
  const pathname = usePathname();
  const params = useSearchParams();
  const view = CALENDAR_VIEWS.find((name) => name === params.get("view")) ?? "year";
  const asked = params.get("date") ?? "";
  const date = isCalendarDate(asked) && asked < today ? asked : today;

  /** Changes the address without asking the server for the page again. */
  function go(next: { view?: CalendarView; date?: string }) {
    const query = new URLSearchParams(params);
    const place = { view, date, ...next };
    if (place.view === "year") query.delete("view");
    else query.set("view", place.view);
    if (place.date >= today) query.delete("date");
    else query.set("date", place.date);
    window.history.replaceState(null, "", query.size > 0 ? `${pathname}?${query}` : pathname);
  }

  return { view, date, go };
}
