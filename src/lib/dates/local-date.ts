/** The calendar date where the user is, as YYYY-MM-DD. */
export function toLocalIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Formats a YYYY-MM-DD calendar date without letting a timezone move it. */
export function formatIsoDate(isoDate: string, options: Intl.DateTimeFormatOptions): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(date);
}
