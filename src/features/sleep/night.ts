import { MINUTES_PER_DAY, MINUTES_PER_HOUR } from "@/lib/dates/minutes";

/** Used until a profile stores the user's own target. */
export const DEFAULT_SLEEP_TARGET_MINUTES = 8 * MINUTES_PER_HOUR;

/**
 * Minutes from bedtime to the next occurrence of the waking time. Clock times
 * only: saved sessions must use real timestamps, which also handle daylight
 * saving changes.
 */
export function minutesBetween(bedtime: number, waking: number): number {
  return (waking - bedtime + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

/** 490 becomes "8h 10m", 480 becomes "8h", 45 becomes "45m". */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

/** "30m under the 8h target", or "Exactly the 8h target". */
export function describeAgainstTarget(minutes: number, targetMinutes: number): string {
  const difference = minutes - targetMinutes;
  const target = formatDuration(targetMinutes);
  if (difference === 0) return `Exactly the ${target} target`;
  return `${formatDuration(Math.abs(difference))} ${difference > 0 ? "over" : "under"} the ${target} target`;
}

/** The night axis runs from 6 PM to noon the next day. */
export const AXIS_START = 18 * MINUTES_PER_HOUR;
export const AXIS_LENGTH = 18 * MINUTES_PER_HOUR;

export type AxisSpan = { left: number; width: number };

/** Places a night on the axis as percentages, or null when it does not fit. */
export function toAxisSpan(bedtime: number, durationMinutes: number): AxisSpan | null {
  const offset = minutesBetween(AXIS_START, bedtime);
  if (durationMinutes <= 0 || offset + durationMinutes > AXIS_LENGTH) return null;
  return {
    left: (offset / AXIS_LENGTH) * 100,
    width: (durationMinutes / AXIS_LENGTH) * 100,
  };
}
