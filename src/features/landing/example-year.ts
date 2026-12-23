import { heatLevel } from "@/components/heatmap/heat-level";
import type { YearDay } from "@/features/moon/fill-year";
import { DEFAULT_SLEEP_TARGET_MINUTES } from "@/features/sleep/night";
import { buildYearGrid } from "@/lib/dates/year-grid";

/** A year that starts on a Friday and has no leap day. */
export const EXAMPLE_YEAR = 2027;

/**
 * Made-up nights for the landing page, always shown as an example. The same
 * numbers come out every time, so the server and the browser agree.
 */
export function buildExampleYear(year: number): YearDay[] {
  let seed = year;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return buildYearGrid(year).days.map(({ date, row }, index) => {
    const skipped = random() < 0.07;
    const season = 34 * Math.cos((index / 365) * 2 * Math.PI);
    const weekend = row === 0 || row === 6 ? 48 : 0;
    const roughPatch = index > 118 && index < 150 ? -105 : 0;
    const minutes = Math.round((430 + season + weekend + roughPatch + (random() + random() - 1) * 130) / 5) * 5;
    return skipped ? { date, value: null, level: 0 } : { date, value: minutes, level: heatLevel(minutes, DEFAULT_SLEEP_TARGET_MINUTES) };
  });
}
