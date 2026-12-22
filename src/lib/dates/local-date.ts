/** The calendar date where the user is, as YYYY-MM-DD. */
export function toLocalIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** A real date from 1970 on, written YYYY-MM-DD. February 30 is not one. */
export function isCalendarDate(value: string): boolean {
  if (!/^(19[7-9]|2\d\d)\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value)) return false;
  return addDays(value, 0) === value;
}

/** Moves a YYYY-MM-DD calendar date by whole days. */
export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const formatters = new Map<string, Intl.DateTimeFormat>();

/** Formats a YYYY-MM-DD calendar date without letting a timezone move it. */
export function formatIsoDate(isoDate: string, options: Intl.DateTimeFormatOptions): string {
  // Creating a formatter is slow, and a year of cells asks for the same few.
  const key = JSON.stringify(options);
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" });
    formatters.set(key, formatter);
  }
  return formatter.format(new Date(`${isoDate}T00:00:00Z`));
}
