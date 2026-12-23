import { reportPerson } from "@/features/community/moderation";
import { reportSchema } from "@/features/community/safety";
import { respondToChange, withInput } from "@/lib/http/respond";

export function POST(request: Request) {
  return respondToChange(request, () => withInput(reportSchema, request, reportPerson));
}
