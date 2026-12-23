import { aboutSchema } from "@/features/profile/about";
import { saveAbout } from "@/features/profile/profile";
import { respondToChange, withInput } from "@/lib/http/respond";

export function PATCH(request: Request) {
  return respondToChange(request, () => withInput(aboutSchema, request, saveAbout));
}
