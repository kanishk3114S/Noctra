import type { NextRequest } from "next/server";

import { listPersonDays } from "@/features/community/people";
import { isUsername } from "@/features/profile/about";
import { yearWithEdges } from "@/features/sleep/days";
import { isCalendarDate } from "@/lib/dates/local-date";
import { respondToRead } from "@/lib/http/respond";

/** Total sleep per date for one year of a public profile. */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/people/[username]/days">) {
  const { username } = await params;
  const year = request.nextUrl.searchParams.get("year") ?? "";
  return respondToRead(isUsername(username) && isCalendarDate(`${year}-01-01`), "Choose a year.", () => {
    const { start, end } = yearWithEdges(year);
    return listPersonDays(username, start, end);
  });
}
