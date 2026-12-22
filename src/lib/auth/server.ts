import "server-only";

import { createNeonAuth } from "@neon/auth/next/server";

import { hasAuthEnv, parseAuthEnv } from "@/lib/env";

let instance: ReturnType<typeof createNeonAuth> | undefined;

export function isAuthConfigured(): boolean {
  return hasAuthEnv(process.env);
}

/** Managed Better Auth. Created on first use so the app builds without Neon. */
export function getAuth() {
  if (!instance) {
    const env = parseAuthEnv(process.env);
    instance = createNeonAuth({
      baseUrl: env.NEON_AUTH_BASE_URL,
      cookies: { secret: env.NEON_AUTH_COOKIE_SECRET },
    });
  }
  return instance;
}
