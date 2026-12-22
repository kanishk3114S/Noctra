import type { SleepSession } from "@/db/types";
import { formatIsoDate } from "@/lib/dates/local-date";
import { formatClock } from "@/lib/dates/minutes";
import { toLocalTime } from "@/lib/dates/time-zone";

import { QUALITY_LABELS } from "./quality";

/** Both ends as the clock showed them where the person slept. */
export function localTimes({ start_at, end_at, timezone }: Pick<SleepSession, "start_at" | "end_at" | "timezone">) {
  const start = toLocalTime(new Date(start_at), timezone);
  const end = toLocalTime(new Date(end_at), timezone);
  return { start, end, clock: `${formatClock(start.minutes)} to ${formatClock(end.minutes)}` };
}

/** The short facts under a sleep: its times, whether it was a nap, and how it felt. */
export function sessionFacts(session: SleepSession): string[] {
  const facts = [localTimes(session).clock];
  if (session.session_type === "nap") facts.push("Nap");
  if (session.quality) facts.push(`Felt ${QUALITY_LABELS[session.quality - 1].toLowerCase()}`);
  return facts;
}

/** "night ending December 22, 11:30 PM to 7:30 AM" */
export function describeSession(session: SleepSession): string {
  const day = formatIsoDate(session.sleep_date, { month: "long", day: "numeric" });
  return `${session.session_type === "nap" ? "nap on" : "night ending"} ${day}, ${localTimes(session).clock}`;
}
