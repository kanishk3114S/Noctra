import "server-only";

import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { getAuth, isAuthConfigured } from "./server";

export type SessionUser = { id: string; email: string; name: string };

/** The signed-in user, validated on the server, or null. Read once per request. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  // Never answer at build time: "signed out" would be baked into the page.
  // connection() would do that too, but isn't allowed where pages are cached.
  await cookies();
  // A page fetched ahead of a click does get cookies, and checking a session reads the clock.
  await io();
  if (!isAuthConfigured()) return null;
  const { data } = await getAuth().getSession();
  if (!data?.session || !data.user) return null;
  const { id, email, name } = data.user;
  return { id, email, name };
});

/** Use wherever user data is read or written. The proxy alone is not enough. */
export async function requireUser(): Promise<SessionUser> {
  return (await getSessionUser()) ?? redirect("/login");
}
