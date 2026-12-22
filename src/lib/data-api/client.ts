import "server-only";

import { fetchWithToken, NeonPostgrestClient } from "@neon/postgrest-js";
import { cookies } from "next/headers";
import { cache } from "react";

import type { Database } from "@/db/types";
import { getAuth } from "@/lib/auth/server";
import { parseDataApiEnv } from "@/lib/env";

import { tokenCache } from "./token-cache";

const SESSION_COOKIE = "__Secure-neon-auth.session_token";

const getToken = cache(async (): Promise<string | null> => {
  const session = (await cookies()).get(SESSION_COOKIE)?.value;
  const known = session && tokenCache.get(session);
  if (known) return known;
  const { data } = await getAuth().token();
  if (session && data?.token) tokenCache.set(session, data.token);
  return data?.token ?? null;
});

/** Call when logging out, so the token goes at once instead of within a minute. */
export async function forgetToken() {
  const session = (await cookies()).get(SESSION_COOKIE)?.value;
  if (session) tokenCache.forget(session);
}

/**
 * The only database client in the app. Each request carries the user's JWT, so
 * Row Level Security decides what it can reach. No token means the call fails.
 */
export function getDataApi() {
  const { NEON_DATA_API_URL } = parseDataApiEnv(process.env);
  return new NeonPostgrestClient<Database>({
    dataApiUrl: NEON_DATA_API_URL,
    options: { global: { fetch: fetchWithToken(getToken) } },
  });
}
