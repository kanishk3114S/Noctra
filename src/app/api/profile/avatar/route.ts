import { deleteAvatar, saveAvatar } from "@/features/profile/profile";
import { respondToChange } from "@/lib/http/respond";

/** The body is the picture itself, already cropped and scaled by the browser. */
export function PUT(request: Request) {
  return respondToChange(request, () => saveAvatar(request));
}

export function DELETE(request: Request) {
  return respondToChange(request, deleteAvatar);
}
