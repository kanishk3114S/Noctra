import type { SleepSession } from "@/db/types";
import { MINUTES_PER_DAY, MINUTES_PER_HOUR, toTimeValue } from "@/lib/dates/minutes";
import { toLocalTime } from "@/lib/dates/time-zone";

import type { SleepInput } from "./schema";

export type SleepValues = Omit<SleepInput, "quality"> & { quality: number | null };

const USUAL_BEDTIME = 23 * MINUTES_PER_HOUR;
const USUAL_WAKING = 7 * MINUTES_PER_HOUR;
const USUAL_NAP = 30;
const USUAL_NAP_END = 14 * MINUTES_PER_HOUR;

/** The Last Night preset, PRD 6.1. Before 7 AM it ends now, so it is never in the future. */
export function lastNight(now: Date, timezone: string): SleepValues {
  const { date, minutes } = toLocalTime(now, timezone);
  return {
    sleepDate: date,
    bedtime: toTimeValue(USUAL_BEDTIME),
    waking: toTimeValue(Math.min(USUAL_WAKING, minutes)),
    timezone,
    type: "main",
    quality: null,
    note: "",
  };
}

/** How long after the last sleep of a day the next one is first guessed to start. */
const USUAL_GAP = 60;

/**
 * A new entry for a chosen date: the night, or a nap when the night is already
 * there. `after` is where the last sleep of that day ended, so that a second nap
 * doesn't start out on top of the first.
 */
export function newSleepOn(date: string, type: SleepValues["type"], now: Date, timezone: string, after = 0): SleepValues {
  const today = toLocalTime(now, timezone);
  const night = lastNight(now, timezone);
  // On today both presets stop at the present, so they are never in the future.
  const latest = date === today.date ? today.minutes : Infinity;
  if (type === "main") return { ...night, sleepDate: date, waking: toTimeValue(Math.min(USUAL_WAKING, latest)) };
  const start = USUAL_NAP_END - USUAL_NAP >= after ? USUAL_NAP_END - USUAL_NAP : after + USUAL_GAP;
  const end = Math.min(start + USUAL_NAP, latest, MINUTES_PER_DAY - 1);
  return { ...night, sleepDate: date, type, bedtime: toTimeValue(Math.max(0, end - USUAL_NAP)), waking: toTimeValue(end) };
}

/** A saved sleep as it was typed, in the timezone it was slept in. */
export function toValues({ sleep_date, start_at, end_at, timezone, session_type, quality, note }: SleepSession): SleepValues {
  return {
    sleepDate: sleep_date,
    bedtime: toTimeValue(toLocalTime(new Date(start_at), timezone).minutes),
    waking: toTimeValue(toLocalTime(new Date(end_at), timezone).minutes),
    timezone,
    type: session_type,
    quality,
    note: note ?? "",
  };
}
