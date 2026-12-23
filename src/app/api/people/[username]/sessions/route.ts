import type { NextRequest } from "next/server";

import { listPersonSessionsOn } from "@/features/community/people";
import { isUsername } from "@/features/profile/about";
import { isCalendarDate } from "@/lib/dates/local-date";
import { respondToRead } from "@/lib/http/respond";

/** Every sleep of one date on a public profile. */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/people/[username]/sessions">) {
  const { username } = await params;
  const date = request.nextUrl.searchParams.get("date") ?? "";
  return respondToRead(isUsername(username) && isCalendarDate(date), "Choose a date.", () => listPersonSessionsOn(username, date));
}
