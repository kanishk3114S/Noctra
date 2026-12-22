import { z } from "zod";

const KEEP_MS = 60_000;
/** Never hand out a token that is about to run out. */
const SPARE_MS = 30_000;
const MOST_ENTRIES = 1000;

const claimsSchema = z.object({ exp: z.number() });

type Entry = { token: string; until: number };

/** When it runs out, in milliseconds. One that doesn't say is never kept. */
function expiryOf(token: string): number {
  try {
    const claims = claimsSchema.parse(JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8")));
    return claims.exp * 1000;
  } catch {
    return 0;
  }
}

/**
 * Remembers each session's access token in server memory for a minute, so one
 * page doesn't ask Neon for the same token again and again. The key is the
 * session cookie itself, so nobody gets a token without holding that session.
 */
export function createTokenCache(now: () => number = Date.now) {
  const entries = new Map<string, Entry>();
  return {
    get(session: string): string | null {
      const entry = entries.get(session);
      if (!entry) return null;
      if (entry.until > now()) return entry.token;
      entries.delete(session);
      return null;
    },
    set(session: string, token: string) {
      const until = Math.min(now() + KEEP_MS, expiryOf(token) - SPARE_MS);
      if (until <= now()) return;
      entries.delete(session);
      entries.set(session, { token, until });
      const [oldest] = entries.keys();
      if (entries.size > MOST_ENTRIES && oldest !== undefined) entries.delete(oldest);
    },
    forget(session: string) {
      entries.delete(session);
    },
  };
}

export const tokenCache = createTokenCache();
