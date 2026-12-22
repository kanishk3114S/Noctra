import { MINUTES_PER_DAY, MINUTES_PER_HOUR } from "./minutes";

const MS_PER_MINUTE = 60_000;

/** Names only, such as "Europe/Paris". Postgres reads offsets like "+05:30" the other way round. */
export function isTimeZone(name: string): boolean {
  if (!/^[A-Za-z]/.test(name)) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: name });
    return true;
  } catch {
    return false;
  }
}

/** The one this device is set to. Browser only: a server reports its own. */
export const deviceTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** A calendar date, YYYY-MM-DD, and the minutes after midnight on it. */
export type LocalTime = { date: string; minutes: number };

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string) {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    const twoDigit = "2-digit";
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: twoDigit,
      day: twoDigit,
      hour: twoDigit,
      minute: twoDigit,
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

/** What the clock and calendar on the wall show at an instant. */
export function toLocalTime(instant: Date, timeZone: string): LocalTime {
  const parts = Object.fromEntries(formatterFor(timeZone).formatToParts(instant).map(({ type, value }) => [type, value]));
  return {
    date: `${parts.year.padStart(4, "0")}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * MINUTES_PER_HOUR + Number(parts.minute),
  };
}

const asIfUtc = ({ date, minutes }: LocalTime) => Date.parse(`${date}T00:00:00Z`) + minutes * MS_PER_MINUTE;

/**
 * The instant a wall clock showed this time. When the clocks went back and it
 * happened twice, the first one. When they went forward and it never happened,
 * null.
 */
export function toInstant(local: LocalTime, timeZone: string): Date | null {
  const wall = asIfUtc(local);
  const dayInMs = MINUTES_PER_DAY * MS_PER_MINUTE;
  // The offsets in force a day either side cover any single clock change.
  const matches = [wall - dayInMs, wall + dayInMs]
    .map((nearby) => wall - (asIfUtc(toLocalTime(new Date(nearby), timeZone)) - nearby))
    .filter((candidate) => asIfUtc(toLocalTime(new Date(candidate), timeZone)) === wall);
  return matches.length === 0 ? null : new Date(Math.min(...matches));
}
