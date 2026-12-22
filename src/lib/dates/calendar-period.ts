import { addDays, formatIsoDate } from "./local-date";
import { DAYS_PER_WEEK } from "./year-grid";

export const CALENDAR_VIEWS = ["year", "month", "week"] as const;
export type CalendarView = (typeof CALENDAR_VIEWS)[number];

/** First and last date shown, both included. */
export type Period = { start: string; end: string };

const pad = (value: number, length = 2) => String(value).padStart(length, "0");
const partsOf = (date: string) => date.split("-").map(Number);
/** Month counts from 1. Day 0 of the next month is the last day of this one. */
const lastDayOf = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

/** 0 = Sunday, 6 = Saturday. */
export const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

/** The year, month or Sunday-to-Saturday week a date falls in. */
export function periodOf(view: CalendarView, date: string): Period {
  const [year, month] = partsOf(date);
  if (view === "year") return { start: `${pad(year, 4)}-01-01`, end: `${pad(year, 4)}-12-31` };
  if (view === "month") return { start: `${date.slice(0, 8)}01`, end: `${date.slice(0, 8)}${pad(lastDayOf(year, month))}` };
  const start = addDays(date, -weekdayOf(date));
  return { start, end: addDays(start, DAYS_PER_WEEK - 1) };
}

/** The same day some periods away, or the month's last day where it doesn't exist. */
export function shiftPeriod(view: CalendarView, date: string, by: number): string {
  if (view === "week") return addDays(date, by * DAYS_PER_WEEK);
  const [year, month, day] = partsOf(date);
  const months = year * 12 + (month - 1) + by * (view === "year" ? 12 : 1);
  const [nextYear, nextMonth] = [Math.floor(months / 12), (months % 12) + 1];
  return `${pad(nextYear, 4)}-${pad(nextMonth)}-${pad(Math.min(day, lastDayOf(nextYear, nextMonth)))}`;
}

/** Every date from first to last, both included. */
export function listDates({ start, end }: Period): string[] {
  const dates: string[] = [];
  for (let date = start; date <= end; date = addDays(date, 1)) dates.push(date);
  return dates;
}

export function periodTitle(view: CalendarView, date: string): string {
  if (view === "year") return date.slice(0, 4);
  if (view === "month") return formatIsoDate(date, { month: "long", year: "numeric" });
  const { start, end } = periodOf("week", date);
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  const first = formatIsoDate(start, { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) });
  return `${first} to ${formatIsoDate(end, { month: "short", day: "numeric", year: "numeric" })}`;
}
