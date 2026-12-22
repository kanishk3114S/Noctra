import { MINUTES_PER_DAY } from "./minutes";

const HALF_DAY = MINUTES_PER_DAY / 2;

/** How far `time` is from `center` the short way round the clock: from -720 up to 720 minutes. */
export function clockOffset(time: number, center: number): number {
  const ahead = (((time - center) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return ahead >= HALF_DAY ? ahead - MINUTES_PER_DAY : ahead;
}

export type ClockAverage = {
  /** Minutes after midnight. */
  average: number;
  /** How far a time usually sits from the average, in minutes. */
  spread: number;
};

const mean = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/**
 * Averages clock times, so 11:50 PM and 12:10 AM make midnight, not noon. The
 * times are placed on a circle to find roughly where they gather, then averaged
 * as distances from there. Null when there are none.
 */
export function averageClock(times: readonly number[]): ClockAverage | null {
  if (times.length === 0) return null;
  const angles = times.map((time) => (time / MINUTES_PER_DAY) * 2 * Math.PI);
  const direction = Math.atan2(mean(angles.map(Math.sin)), mean(angles.map(Math.cos)));
  const center = (direction / (2 * Math.PI)) * MINUTES_PER_DAY;
  const average = Math.round(center + mean(times.map((time) => clockOffset(time, center))));
  return {
    average: ((average % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY,
    spread: Math.round(mean(times.map((time) => Math.abs(clockOffset(time, average))))),
  };
}
