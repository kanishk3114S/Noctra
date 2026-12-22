import { deleteEntry, getEntry, saveEntry } from "@/features/goals/goals";
import { entryInputSchema } from "@/features/goals/schema";
import { isCalendarDate } from "@/lib/dates/local-date";
import { isRowId, NOT_FOUND, respondToChange, respondToRead, withInput } from "@/lib/http/respond";

type Context = RouteContext<"/api/goals/[id]/entries/[date]">;

const isDay = ({ id, date }: { id: string; date: string }) => isRowId(id) && isCalendarDate(date);

/** One recorded day with its note, or null. */
export async function GET(_: Request, { params }: Context) {
  const day = await params;
  return respondToRead(isDay(day), "Choose a goal and a date.", () => getEntry(day.id, day.date));
}

/** Records the day, or replaces it. */
export async function PUT(request: Request, { params }: Context) {
  const day = await params;
  return respondToChange(request, async () => (isDay(day) ? withInput(entryInputSchema, request, (input) => saveEntry(day.id, day.date, input)) : NOT_FOUND));
}

export async function DELETE(request: Request, { params }: Context) {
  const day = await params;
  return respondToChange(request, async () => (isDay(day) ? deleteEntry(day.id, day.date) : NOT_FOUND));
}
