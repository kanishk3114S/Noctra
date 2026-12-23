import { reviewReport } from "@/features/community/moderation";
import { reviewSchema } from "@/features/community/safety";
import { isRowId, NOT_FOUND, respondToChange, withInput } from "@/lib/http/respond";

/** A moderator's decision. For anyone else there is no such report. */
export async function PATCH(request: Request, { params }: RouteContext<"/api/reports/[id]">) {
  const { id } = await params;
  return respondToChange(request, async () => (isRowId(id) ? withInput(reviewSchema, request, ({ decision }) => reviewReport(id, decision)) : NOT_FOUND));
}
