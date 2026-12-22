import { formatClock, MINUTES_PER_DAY, MINUTES_PER_HOUR } from "@/lib/dates/minutes";

import { type DurationSummary, summarizeDurations } from "./days";
import { AXIS_LENGTH, AXIS_START } from "./night";

/** A night placed on the 6 PM to noon axis. `start` is minutes after 6 PM. */
export type AxisNight = { start: number; duration: number };

export type NightEdge = "bedtime" | "waking";

export const DRAG_STEP = 15;
const SHORTEST_NIGHT = MINUTES_PER_HOUR;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Moves one end of a night to `offset` minutes after 6 PM, keeping the other end still. */
export function moveEdge(night: AxisNight, edge: NightEdge, offset: number): AxisNight {
  const snapped = Math.round(offset / DRAG_STEP) * DRAG_STEP;
  const end = night.start + night.duration;
  if (edge === "bedtime") {
    const start = clamp(snapped, 0, end - SHORTEST_NIGHT);
    return { start, duration: end - start };
  }
  return { start: night.start, duration: clamp(snapped, night.start + SHORTEST_NIGHT, AXIS_LENGTH) - night.start };
}

/** Minutes after 6 PM as a clock time: 330 becomes "11:30 PM". */
export function formatAxisClock(offset: number): string {
  return formatClock((AXIS_START + Math.round(offset)) % MINUTES_PER_DAY);
}

export type NightsSummary = DurationSummary & {
  averageBedtime: number;
  averageWaking: number;
  /** How far bedtime sat from its own average, on average, in minutes. */
  bedtimeSpread: number;
};

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** Adds clock times to the shared duration formulas. Null when nothing is recorded. */
export function summarizeNights(nights: readonly AxisNight[], targetMinutes: number): NightsSummary | null {
  const durations = summarizeDurations(
    nights.map(({ duration }) => duration),
    targetMinutes,
  );
  if (!durations) return null;
  const starts = nights.map(({ start }) => start);
  const averageBedtime = mean(starts);
  return {
    ...durations,
    averageBedtime,
    averageWaking: mean(nights.map(({ start, duration }) => start + duration)),
    bedtimeSpread: Math.round(mean(starts.map((start) => Math.abs(start - averageBedtime)))),
  };
}
