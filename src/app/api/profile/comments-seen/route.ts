import { seenSchema } from "@/features/community/comment";
import { markCommentsSeen } from "@/features/community/people";
import { respondToChange, withInput } from "@/lib/http/respond";

export function PUT(request: Request) {
  return respondToChange(request, () => withInput(seenSchema, request, ({ until }) => markCommentsSeen(until)));
}
