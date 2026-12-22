import { describe, expect, it } from "vitest";

import { buildYearGrid } from "@/lib/dates/year-grid";

describe("buildYearGrid", () => {
  it("covers every day of a common year and a leap year", () => {
    expect(buildYearGrid(2026).days).toHaveLength(365);
    expect(buildYearGrid(2028).days).toHaveLength(366);
    expect(buildYearGrid(2028).days.some((day) => day.date === "2028-02-29")).toBe(true);
  });

  it("treats century years correctly", () => {
    expect(buildYearGrid(2100).days).toHaveLength(365);
    expect(buildYearGrid(2000).days).toHaveLength(366);
  });

  it("starts 2026 on a Thursday and ends it on a Thursday", () => {
    const { days, columns } = buildYearGrid(2026);
    expect(days[0]).toEqual({ date: "2026-01-01", column: 0, row: 4 });
    expect(days.at(-1)).toEqual({ date: "2026-12-31", column: 52, row: 4 });
    expect(columns).toBe(53);
  });

  it("needs 54 columns when a leap year starts on a Saturday", () => {
    expect(buildYearGrid(2028).columns).toBe(54);
  });

  it("moves to a new column exactly on Sundays", () => {
    const { days } = buildYearGrid(2027);
    for (let i = 1; i < days.length; i += 1) {
      const step = days[i].column - days[i - 1].column;
      expect(step).toBe(days[i].row === 0 ? 1 : 0);
    }
  });

  it("places twelve month labels over the week holding the 1st", () => {
    const { monthColumns } = buildYearGrid(2026);
    expect(monthColumns).toHaveLength(12);
    expect(monthColumns[0]).toBe(0);
    expect(monthColumns[1]).toBe(5); // Sunday, February 1
  });
});
