import { addDays } from "./local-date";

/** The most calendar days in a row among the dates given. A missing day ends a run. */
export function longestRun(dates: ReadonlySet<string>): number {
  let best = 0;
  for (const first of dates) {
    if (dates.has(addDays(first, -1))) continue;
    let length = 1;
    while (dates.has(addDays(first, length))) length++;
    best = Math.max(best, length);
  }
  return best;
}

/** The run that ends today, or yesterday while today is still `open`: there is time left to do it. */
export function currentRun(dates: ReadonlySet<string>, today: string, isTodayOpen: boolean): number {
  let day = !dates.has(today) && isTodayOpen ? addDays(today, -1) : today;
  let length = 0;
  for (; dates.has(day); day = addDays(day, -1)) length++;
  return length;
}
