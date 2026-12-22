import type { Period } from "@/lib/dates/calendar-period";
import { addDays, isCalendarDate } from "@/lib/dates/local-date";

/** PRD 9.2, in the order they are offered. */
export const RANGES = [
  { id: "7", label: "7 days" },
  { id: "30", label: "30 days" },
  { id: "90", label: "90 days" },
  { id: "year", label: "This year" },
  { id: "last-year", label: "Last year" },
  { id: "custom", label: "Custom" },
] as const;
export type RangeId = (typeof RANGES)[number]["id"];

/** Two years, leap day included. Longer ranges would be too fine to read and slow to load. */
export const MAX_DAYS = 731;

/** The dates a preset covers. Both ends count, so "7 days" is today and the six before. */
export function presetPeriod(id: Exclude<RangeId, "custom">, today: string): Period {
  const year = Number(today.slice(0, 4));
  if (id === "year") return { start: `${year}-01-01`, end: today };
  if (id === "last-year") return { start: `${year - 1}-01-01`, end: `${year - 1}-12-31` };
  return { start: addDays(today, 1 - Number(id)), end: today };
}

/** What is wrong with a custom range, or null when it works. */
export function periodProblem({ start, end }: Period, today: string): string | null {
  if (!isCalendarDate(start) || !isCalendarDate(end)) return "Choose both dates.";
  if (start > end) return "The first date has to come before the last.";
  if (end > today) return "The last date can't be in the future.";
  if (addDays(start, MAX_DAYS) <= end) return "Choose two years or less.";
  return null;
}
