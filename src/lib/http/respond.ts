import "server-only";

import { unstable_rethrow } from "next/navigation";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";

import { SIGNED_OUT, UNREACHABLE } from "./messages";
import { isSameOrigin } from "./same-origin";

/** How a change ended. Anything unexpected is thrown instead. */
export type ChangeOutcome = { ok: true; /** Of something new that has a page to open. */ id?: string } | { ok: false; status: 400 | 404 | 409 | 429; message: string; field?: string };

export const NOT_FOUND: ChangeOutcome = { ok: false, status: 404, message: "There is no such entry." };

/** What the form gets back when something is wrong. */
type Failure = { message: string; field?: string };

const fail = (status: number, body: Failure) => Response.json(body, { status });

/**
 * `next dev` keeps its own copy of what "use cache: private" returned, per set of
 * cookies, and would answer with the old one after a save. A new cookie value
 * makes it read again. Production keeps no such copy, so it needs none.
 */
function saved(id?: string): Response {
  const headers = process.env.NODE_ENV === "development" ? { "Set-Cookie": `noctra-dev-saved=${Date.now()}; Path=/; HttpOnly; SameSite=Lax` } : undefined;
  return id === undefined ? new Response(null, { status: 204, headers }) : Response.json({ id }, { status: 201, headers });
}

/** Checks every change the same way: our own page, a signed-in person, and a contained failure. */
export async function respondToChange(request: Request, change: () => Promise<ChangeOutcome>): Promise<Response> {
  if (!isSameOrigin(request)) return fail(403, { message: "This request didn't come from NOCTRA." });
  try {
    if (!(await getSessionUser())) return fail(401, { message: SIGNED_OUT });
    const result = await change();
    if (result.ok) return saved(result.id);
    return fail(result.status, { message: result.message, field: result.field });
  } catch (error) {
    unstable_rethrow(error);
    console.error(error);
    return fail(500, { message: UNREACHABLE });
  }
}

/** Answers a read with the signed-in person's own data, never cached. `load` may build its own response, for a file. */
export async function respondToRead(isValid: boolean, problem: string, load: () => Promise<unknown>): Promise<Response> {
  try {
    if (!(await getSessionUser())) return fail(401, { message: SIGNED_OUT });
    if (!isValid) return fail(400, { message: problem });
    const loaded = await load();
    if (loaded instanceof Response) return loaded;
    return Response.json(loaded, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    unstable_rethrow(error);
    console.error(error);
    return fail(500, { message: UNREACHABLE });
  }
}

/** Reads and validates the body before `save` sees it. */
export async function withInput<Schema extends z.ZodType>(schema: Schema, request: Request, save: (input: z.output<Schema>) => Promise<ChangeOutcome>): Promise<ChangeOutcome> {
  const body: unknown = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (parsed.success) return save(parsed.data);
  const [issue] = parsed.error.issues;
  const field = issue?.path[0];
  return { ok: false, status: 400, message: issue?.message ?? "Check what you entered.", field: typeof field === "string" ? field : undefined };
}

const idSchema = z.uuid();

export const isRowId = (id: string) => idSchema.safeParse(id).success;
