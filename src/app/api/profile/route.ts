import { savePreferences } from "@/features/profile/profile";
import { preferencesSchema } from "@/features/profile/schema";
import { respondToChange, withInput } from "@/lib/http/respond";

export function PATCH(request: Request) {
  return respondToChange(request, () => withInput(preferencesSchema, request, savePreferences));
}
