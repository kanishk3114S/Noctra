import type { NextRequest } from "next/server";

import { respondToChange, respondToRead, withSleepInput } from "@/features/sleep/respond";
import { createSession, listSessionsOn } from "@/features/sleep/sessions";
import { isCalendarDate } from "@/lib/dates/local-date";

/** Every sleep that counts toward one date, earliest first. */
export function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get("date") ?? "";
  return respondToRead(isCalendarDate(date), "Choose a date.", () => listSessionsOn(date));
}

export function POST(request: Request) {
  return respondToChange(request, () => withSleepInput(request, createSession));
}
