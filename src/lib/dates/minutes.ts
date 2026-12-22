export const MINUTES_PER_HOUR = 60;
export const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

/** Parses an HH:MM value from a time input into minutes after midnight. */
export function parseTimeOfDay(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return null;
  return Number(match[1]) * MINUTES_PER_HOUR + Number(match[2]);
}

/** Minutes after midnight as a time input wants them: 450 becomes "07:30". */
export function toTimeValue(minutes: number): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(minutes / MINUTES_PER_HOUR))}:${pad(minutes % MINUTES_PER_HOUR)}`;
}

/** Minutes after midnight for people: 1410 becomes "11:30 PM". */
export function formatClock(minutes: number): string {
  const hour = Math.floor(minutes / MINUTES_PER_HOUR);
  return `${hour % 12 || 12}:${String(minutes % MINUTES_PER_HOUR).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}
