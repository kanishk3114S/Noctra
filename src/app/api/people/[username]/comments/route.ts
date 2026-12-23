import type { NextRequest } from "next/server";
import { z } from "zod";

import { commentSchema } from "@/features/community/comment";
import { addComment, listComments } from "@/features/community/people";
import { isUsername } from "@/features/profile/about";
import { NOT_FOUND, respondToChange, respondToRead, withInput } from "@/lib/http/respond";

type Context = RouteContext<"/api/people/[username]/comments">;

const querySchema = z.object({ session: z.uuid().nullable(), before: z.iso.datetime({ offset: true }).nullable() });

/** Comments on a public profile, or on one of its nights, newest first. */
export async function GET(request: NextRequest, { params }: Context) {
  const { username } = await params;
  const { searchParams } = request.nextUrl;
  const query = querySchema.safeParse({ session: searchParams.get("session"), before: searchParams.get("before") });
  return respondToRead(isUsername(username) && query.success, "There are no such comments.", async () =>
    query.success ? listComments(username, query.data.session, query.data.before) : null,
  );
}

export async function POST(request: Request, { params }: Context) {
  const { username } = await params;
  return respondToChange(request, async () => (isUsername(username) ? withInput(commentSchema, request, (input) => addComment(username, input)) : NOT_FOUND));
}
