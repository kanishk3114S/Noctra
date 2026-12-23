import { readAvatar } from "@/features/community/people";
import { isRowId, respondToRead } from "@/lib/http/respond";

/** A new picture gets a new ID, so this one never changes. */
export async function GET(_: Request, { params }: RouteContext<"/api/avatars/[id]">) {
  const { id } = await params;
  return respondToRead(isRowId(id), "There is no such picture.", async () => {
    const image = await readAvatar(id);
    if (!image) return new Response(null, { status: 404 });
    return new Response(image, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=31536000, immutable" } });
  });
}
