import { sleepInputSchema } from "@/features/sleep/schema";
import { deleteSession, updateSession } from "@/features/sleep/sessions";
import { isRowId, NOT_FOUND, respondToChange, withInput } from "@/lib/http/respond";

type Context = RouteContext<"/api/sleep-sessions/[id]">;

export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  return respondToChange(request, async () => (isRowId(id) ? withInput(sleepInputSchema, request, (input) => updateSession(id, input)) : NOT_FOUND));
}

export async function DELETE(request: Request, { params }: Context) {
  const { id } = await params;
  return respondToChange(request, async () => (isRowId(id) ? deleteSession(id) : NOT_FOUND));
}
