import { MINUTES_PER_DAY, MINUTES_PER_HOUR, parseTimeOfDay } from "@/lib/dates/minutes";
import type { PersonSession, SleepSession } from "@/db/types";

import { minutesAsleep } from "./days";
import { localTimes } from "./describe-session";
import { AXIS_LENGTH, AXIS_START } from "./night";

/** One sleep placed on its day. Both ends are minutes from that day's midnight, so the evening before is negative. */
export type SleepBlock = {
  id: string;
  isNap: boolean;
  start: number;
  end: number;
  /** Time asleep. Differs from `end - start` when the clocks changed. */
  minutes: number;
  /** Time since the sleep before it. Null for the first one. */
  gap: number | null;
};

const MS_PER_MINUTE = 60_000;
const daysApart = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / (MINUTES_PER_DAY * MS_PER_MINUTE));

type Placed = Omit<SleepBlock, "gap"> & { gap?: number };

/** Puts blocks in order. On a clock that changed in between, two could seem to overlap, so each starts where the last one ended. */
function inOrder(placed: readonly Placed[]): SleepBlock[] {
  const blocks: SleepBlock[] = [];
  for (const block of [...placed].sort((a, b) => a.end - b.end)) {
    const previous = blocks.at(-1);
    const start = Math.max(block.start, previous?.end ?? -Infinity);
    blocks.push({ ...block, start, end: Math.max(block.end, start + 1), gap: previous ? (block.gap ?? start - previous.end) : null });
  }
  return blocks;
}

/** Every sleep of one day, earliest first. */
export function toBlocks(sessions: readonly SleepSession[]): SleepBlock[] {
  const sorted = [...sessions].sort((a, b) => Date.parse(a.end_at) - Date.parse(b.end_at));
  return inOrder(
    sorted.map((session, index) => {
      const { start, end } = localTimes(session);
      const before = sorted.at(index - 1);
      return {
        id: session.id,
        isNap: session.session_type === "nap",
        start: start.minutes - daysApart(start.date, end.date) * MINUTES_PER_DAY,
        end: end.minutes,
        minutes: minutesAsleep(session),
        gap: index > 0 && before ? Math.round((Date.parse(session.start_at) - Date.parse(before.end_at)) / MS_PER_MINUTE) : undefined,
      };
    }),
  );
}

/** The same for someone else's day, which comes as clock times only. */
export function toPersonBlocks(sessions: readonly PersonSession[]): SleepBlock[] {
  return inOrder(
    sessions.map(({ id, session_type, starts, ends, minutes }) => {
      const [startDate, startTime] = starts.split("T");
      const [endDate, endTime] = ends.split("T");
      return { id, isNap: session_type === "nap", start: (parseTimeOfDay(startTime) ?? 0) - daysApart(startDate, endDate) * MINUTES_PER_DAY, end: parseTimeOfDay(endTime) ?? 0, minutes };
    }),
  );
}

export type TrackWindow = { from: number; to: number };

/** Labels sit every three hours, so the window starts and ends on one. */
const STEP = 3 * MINUTES_PER_HOUR;
const EVENING = AXIS_START - MINUTES_PER_DAY;

/** The usual 6 PM to noon, made longer where the day needs it. */
export function trackWindow(blocks: readonly SleepBlock[]): TrackWindow {
  return {
    from: Math.min(EVENING, ...blocks.map(({ start }) => Math.floor(start / STEP) * STEP)),
    to: Math.max(EVENING + AXIS_LENGTH, ...blocks.map(({ end }) => Math.ceil(end / STEP) * STEP)),
  };
}

/** Where something sits in the window, as percentages. */
export function placeInWindow({ from, to }: TrackWindow, start: number, end: number) {
  return { left: `${((start - from) / (to - from)) * 100}%`, width: `${((end - start) / (to - from)) * 100}%` };
}

/** Rows of consecutive sleeps that belong to the same day, in the order given. */
export function groupByDay<Session extends { sleep_date: string }>(sessions: readonly Session[]): { date: string; sessions: Session[] }[] {
  const days: { date: string; sessions: Session[] }[] = [];
  for (const session of sessions) {
    const day = days.at(-1);
    if (day?.date === session.sleep_date) day.sessions.push(session);
    else days.push({ date: session.sleep_date, sessions: [session] });
  }
  return days;
}

/** Leaves out the last day when the page may have cut it in two, unless it is the only one. */
export function wholeDays<Session extends { sleep_date: string }>(sessions: readonly Session[], hasMore: boolean): Session[] {
  const last = sessions.at(-1)?.sleep_date;
  // Only the rows at the very end go: the next page starts right after the last one kept.
  const kept = hasMore ? sessions.findLastIndex(({ sleep_date }) => sleep_date !== last) + 1 : 0;
  return sessions.slice(0, kept || undefined);
}
