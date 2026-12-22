import "server-only";

import { fetchWithToken, NeonPostgrestClient } from "@neon/postgrest-js";
import { cache } from "react";

import type { Database } from "@/db/types";
import { getAuth } from "@/lib/auth/server";
import { parseDataApiEnv } from "@/lib/env";

const getToken = cache(async (): Promise<string | null> => {
  const { data } = await getAuth().token();
  return data?.token ?? null;
});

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
