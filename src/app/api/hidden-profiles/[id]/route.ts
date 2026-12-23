import { showProfileAgain } from "@/features/community/moderation";
import { isRowId, NOT_FOUND, respondToChange } from "@/lib/http/respond";

/** Shows a hidden profile again. Moderators only. */
export async function DELETE(request: Request, { params }: RouteContext<"/api/hidden-profiles/[id]">) {
  const { id } = await params;
  return respondToChange(request, async () => (isRowId(id) ? showProfileAgain(id) : NOT_FOUND));
}
