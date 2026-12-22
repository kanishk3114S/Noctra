import { addDays, isCalendarDate } from "@/lib/dates/local-date";
import { MINUTES_PER_DAY, parseTimeOfDay } from "@/lib/dates/minutes";
import { toInstant } from "@/lib/dates/time-zone";

/** What someone types: the morning they woke up, and the two clock times. */
export type SleepTimes = {
  /** YYYY-MM-DD, the local date they woke up. */
  sleepDate: string;
  /** HH:MM */
  bedtime: string;
  /** HH:MM */
  waking: string;
  timezone: string;
};

export type SleepField = "sleepDate" | "bedtime" | "waking";

export type ResolvedSession = { ok: true; startAt: Date; endAt: Date; minutes: number } | { ok: false; field: SleepField; message: string };

/** Clocks on two devices never agree exactly. */
const CLOCK_TOLERANCE_MS = 2 * 60_000;

const invalid = (field: SleepField, message: string): ResolvedSession => ({ ok: false, field, message });

/**
 * Turns the typed times into real timestamps, or says what is wrong. The form
 * and the server both use this, so they can never disagree. Bedtime belongs to
 * the evening before unless it is earlier in the day than waking.
 */
export function resolveSession({ sleepDate, bedtime, waking, timezone }: SleepTimes, now: Date): ResolvedSession {
  if (!isCalendarDate(sleepDate)) return invalid("sleepDate", "Enter the date you woke up.");
  const [start, end] = [parseTimeOfDay(bedtime), parseTimeOfDay(waking)];
  if (start === null) return invalid("bedtime", "Enter the time you fell asleep.");
  if (end === null) return invalid("waking", "Enter the time you woke up.");
  if (start === end) return invalid("waking", "These two times can't be the same.");

  const startAt = toInstant({ date: start < end ? sleepDate : addDays(sleepDate, -1), minutes: start }, timezone);
  const endAt = toInstant({ date: sleepDate, minutes: end }, timezone);
  const skipped = "The clocks went forward and skipped this time. Pick one just before or after.";
  if (!startAt) return invalid("bedtime", skipped);
  if (!endAt) return invalid("waking", skipped);
  if (endAt.getTime() > now.getTime() + CLOCK_TOLERANCE_MS) return invalid("waking", "This is still in the future. Log it once you've woken up.");

  const minutes = Math.round((endAt.getTime() - startAt.getTime()) / 60_000);
  if (minutes <= 0 || minutes > MINUTES_PER_DAY) return invalid("waking", "One sleep can't be longer than 24 hours.");
  return { ok: true, startAt, endAt, minutes };
}
