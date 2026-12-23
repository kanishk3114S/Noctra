import { deleteComment } from "@/features/community/people";
import { isRowId, NOT_FOUND, respondToChange } from "@/lib/http/respond";

export async function DELETE(request: Request, { params }: RouteContext<"/api/comments/[id]">) {
  const { id } = await params;
  return respondToChange(request, async () => (isRowId(id) ? deleteComment(id) : NOT_FOUND));
}
