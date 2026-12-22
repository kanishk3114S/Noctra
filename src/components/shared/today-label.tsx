"use client";

import { formatIsoDate } from "@/lib/dates/local-date";
import { useLocalToday } from "@/lib/dates/use-local-today";

export function TodayLabel() {
  const today = useLocalToday();
  // The non-breaking space holds the line until the local date is known.
  if (!today) return <>{"\u00a0"}</>;
  return <time dateTime={today}>{formatIsoDate(today, { weekday: "long", month: "long", day: "numeric" })}</time>;
}
