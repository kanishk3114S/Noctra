import type { NextRequest } from "next/server";

import { sleepInputSchema } from "@/features/sleep/schema";
import { createSession, listSessionsOn } from "@/features/sleep/sessions";
import { isCalendarDate } from "@/lib/dates/local-date";
import { respondToChange, respondToRead, withInput } from "@/lib/http/respond";

/** Every sleep that counts toward one date, earliest first. */
export function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get("date") ?? "";
  return respondToRead(isCalendarDate(date), "Choose a date.", () => listSessionsOn(date));
}

export function POST(request: Request) {
  return respondToChange(request, () => withInput(sleepInputSchema, request, createSession));
}
