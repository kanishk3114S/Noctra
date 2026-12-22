import "server-only";

import { cache } from "react";

import type { Profile } from "@/db/types";
import { requireUser } from "@/lib/auth/session";
import { getDataApi } from "@/lib/data-api/client";

const UNIQUE_VIOLATION = "23505";
const DISPLAY_NAME_MAX = 80;

/**
 * The signed-in user's profile, created the first time it is needed. Every other
 * user-owned row references it. The database fills in the ID from the verified
 * token, so no user ID is ever sent. Read once per request.
 */
export const getOrCreateProfile = cache(async (): Promise<Profile> => {
  const user = await requireUser();
  const profiles = () => getDataApi().from("profiles");

  const existing = await profiles().select("*").maybeSingle();
  if (existing.error) throw new Error(`Could not load the profile (${existing.error.code})`);
  if (existing.data) return existing.data;

  const displayName = (user.name.trim() || user.email).slice(0, DISPLAY_NAME_MAX);
  const created = await profiles().insert({ display_name: displayName }).select("*").single();
  if (!created.error) return created.data;

  // Another request created it first.
  if (created.error.code === UNIQUE_VIOLATION) {
    const retry = await profiles().select("*").single();
    if (!retry.error) return retry.data;
  }
  throw new Error(`Could not create the profile (${created.error.code})`);
});

/** Remembers where someone is the first time they log sleep. Never replaces a stored timezone. */
export async function rememberTimezone(timezone: string): Promise<void> {
  await requireUser();
  const { error } = await getDataApi().from("profiles").update({ timezone }).is("timezone", null);
  if (error) throw new Error(`Could not save the timezone (${error.code})`);
}
