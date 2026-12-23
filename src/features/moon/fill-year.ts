import { type HeatLevel, heatLevel } from "@/components/heatmap/heat-level";
import { buildYearGrid } from "@/lib/dates/year-grid";

export type YearDay = { date: string; value: number | null; level: HeatLevel };

/** Every date of a year, January first, with what was recorded where there is any. */
export function fillYear(year: number, values: ReadonlyMap<string, number>, target: number): YearDay[] {
  return buildYearGrid(year).days.map(({ date }) => {
    const value = values.get(date) ?? null;
    return { date, value, level: heatLevel(value, target) };
  });
}
