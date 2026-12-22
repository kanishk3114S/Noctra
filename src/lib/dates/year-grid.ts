export const DAYS_PER_WEEK = 7;

export type YearGridDay = {
  /** Calendar date as YYYY-MM-DD. */
  date: string;
  /** 0-based week column. */
  column: number;
  /** 0 = Sunday, 6 = Saturday. */
  row: number;
};

export type YearGrid = {
  year: number;
  columns: number;
  days: YearGridDay[];
  /** The week column holding the 1st of each month, January first. */
  monthColumns: number[];
};

/**
 * Lays a calendar year out as Sunday-to-Saturday week columns. Works in UTC on
 * purpose: these are calendar dates, not instants, so no timezone or daylight
 * saving change may shift them.
 */
export function buildYearGrid(year: number): YearGrid {
  const days: YearGridDay[] = [];
  const monthColumns: number[] = [];
  const cursor = new Date(Date.UTC(year, 0, 1));
  const leadingBlanks = cursor.getUTCDay();

  while (cursor.getUTCFullYear() === year) {
    const column = Math.floor((leadingBlanks + days.length) / DAYS_PER_WEEK);
    if (cursor.getUTCDate() === 1) monthColumns.push(column);
    days.push({ date: cursor.toISOString().slice(0, 10), column, row: cursor.getUTCDay() });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return {
    year,
    columns: Math.ceil((leadingBlanks + days.length) / DAYS_PER_WEEK),
    days,
    monthColumns,
  };
}
