import { blockPerson } from "@/features/community/moderation";
import { blockSchema } from "@/features/community/safety";
import { respondToChange, withInput } from "@/lib/http/respond";

export function POST(request: Request) {
  return respondToChange(request, () => withInput(blockSchema, request, blockPerson));
}
