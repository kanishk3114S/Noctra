import type { NextRequest } from "next/server";

import { respondToRead } from "@/features/sleep/respond";
import { listSleepDays } from "@/features/sleep/sessions";
import { yearWithEdges } from "@/features/sleep/days";
import { isCalendarDate } from "@/lib/dates/local-date";

/** Total sleep per date for one year, and the few days its first and last week share with its neighbours. */
export function GET(request: NextRequest) {
  const year = request.nextUrl.searchParams.get("year") ?? "";
  return respondToRead(isCalendarDate(`${year}-01-01`), "Choose a year.", () => {
    const { start, end } = yearWithEdges(year);
    return listSleepDays(start, end);
  });
}
