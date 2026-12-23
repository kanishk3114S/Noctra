import { unblockPerson } from "@/features/community/moderation";
import { isRowId, NOT_FOUND, respondToChange } from "@/lib/http/respond";

export async function DELETE(request: Request, { params }: RouteContext<"/api/blocks/[id]">) {
  const { id } = await params;
  return respondToChange(request, async () => (isRowId(id) ? unblockPerson(id) : NOT_FOUND));
}
