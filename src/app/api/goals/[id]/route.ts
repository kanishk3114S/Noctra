import { z } from "zod";

import { deleteGoal, setArchived, updateGoal } from "@/features/goals/goals";
import { archiveSchema, goalInputSchema } from "@/features/goals/schema";
import { isRowId, NOT_FOUND, respondToChange, withInput } from "@/lib/http/respond";

type Context = RouteContext<"/api/goals/[id]">;

const isArchiving = (body: unknown) => z.object({ archived: z.unknown() }).safeParse(body).success;

/** Takes every editable field, or only `archived`. */
export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  return respondToChange(request, async () => {
    if (!isRowId(id)) return NOT_FOUND;
    const body: unknown = await request.clone().json().catch(() => null);
    return isArchiving(body)
      ? withInput(archiveSchema, request, ({ archived }) => setArchived(id, archived))
      : withInput(goalInputSchema, request, (input) => updateGoal(id, input));
  });
}

export async function DELETE(request: Request, { params }: Context) {
  const { id } = await params;
  return respondToChange(request, async () => (isRowId(id) ? deleteGoal(id) : NOT_FOUND));
}
