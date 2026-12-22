import { createGoal } from "@/features/goals/goals";
import { goalInputSchema } from "@/features/goals/schema";
import { respondToChange, withInput } from "@/lib/http/respond";

export function POST(request: Request) {
  return respondToChange(request, () => withInput(goalInputSchema, request, createGoal));
}
