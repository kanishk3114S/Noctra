import "server-only";

import { unstable_rethrow } from "next/navigation";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { SIGNED_OUT, UNREACHABLE } from "@/lib/http/messages";
import { isSameOrigin } from "@/lib/http/same-origin";

import { sleepInputSchema, type ValidSleepInput } from "./schema";
import type { SaveResult } from "./sessions";

/** What the form gets back when something is wrong. */
export type SaveFailure = { message: string; field?: string };

const fail = (status: number, body: SaveFailure) => Response.json(body, { status });

/** Checks every change the same way: our own page, a signed-in person, and a contained failure. */
export async function respondToChange(request: Request, change: () => Promise<SaveResult>): Promise<Response> {
  if (!isSameOrigin(request)) return fail(403, { message: "This request didn't come from NOCTRA." });
  try {
    if (!(await getSessionUser())) return fail(401, { message: SIGNED_OUT });
    const result = await change();
    if (result.ok) return new Response(null, { status: 204 });
    return fail(result.status, { message: result.message, field: result.field });
  } catch (error) {
    unstable_rethrow(error);
    console.error(error);
    return fail(500, { message: UNREACHABLE });
  }
}

/** Answers a read with the signed-in person's own data, never cached. */
export async function respondToRead(isValid: boolean, problem: string, load: () => Promise<unknown>): Promise<Response> {
  try {
    if (!(await getSessionUser())) return fail(401, { message: SIGNED_OUT });
    if (!isValid) return fail(400, { message: problem });
    return Response.json(await load(), { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    unstable_rethrow(error);
    console.error(error);
    return fail(500, { message: UNREACHABLE });
  }
}

/** Reads and validates the body before `save` sees it. */
export async function withSleepInput(request: Request, save: (input: ValidSleepInput) => Promise<SaveResult>): Promise<SaveResult> {
  const body: unknown = await request.json().catch(() => null);
  const parsed = sleepInputSchema.safeParse(body);
  if (parsed.success) return save(parsed.data);
  const [issue] = parsed.error.issues;
  const field = issue.path[0];
  return { ok: false, status: 400, message: issue.message, field: typeof field === "string" ? field : undefined };
}

const idSchema = z.uuid();

export const isSessionId = (id: string) => idSchema.safeParse(id).success;
