import { isSessionId, respondToChange, withSleepInput } from "@/features/sleep/respond";
import { deleteSession, type SaveResult, updateSession } from "@/features/sleep/sessions";

type Context = RouteContext<"/api/sleep-sessions/[id]">;

const NOT_FOUND: SaveResult = { ok: false, status: 404, message: "There is no such entry." };

export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  return respondToChange(request, async () => (isSessionId(id) ? withSleepInput(request, (input) => updateSession(id, input)) : NOT_FOUND));
}

export async function DELETE(request: Request, { params }: Context) {
  const { id } = await params;
  return respondToChange(request, async () => (isSessionId(id) ? deleteSession(id) : NOT_FOUND));
}
