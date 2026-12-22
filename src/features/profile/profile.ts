import "server-only";

import { cacheLife } from "next/cache";
import { cache } from "react";

import type { Profile } from "@/db/types";
import { requireUser } from "@/lib/auth/session";
import { getDataApi } from "@/lib/data-api/client";
import type { ChangeOutcome } from "@/lib/http/respond";

import { DISPLAY_NAME_MAX, type Preferences } from "./schema";

const UNIQUE_VIOLATION = "23505";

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

/** The profile for showing on a page. Kept in the browser, so never use it to decide a change. */
export async function readProfile(): Promise<Profile> {
  "use cache: private";
  cacheLife("personal");
  return getOrCreateProfile();
}

const CHECK_VIOLATION = "23514";
const INVALID_PARAMETER = "22023";

export async function savePreferences({ name, sleepTarget, timezone }: Preferences): Promise<ChangeOutcome> {
  const { id } = await getOrCreateProfile();
  const { error } = await getDataApi().from("profiles").update({ display_name: name, sleep_target_minutes: sleepTarget, timezone }).eq("id", id);
  if (!error) return { ok: true };
  // The rest was checked already, so this is a timezone Postgres doesn't know.
  if (error.code === CHECK_VIOLATION || error.code === INVALID_PARAMETER) {
    return { ok: false, status: 400, message: "This timezone can't be used. Choose another one.", field: "timezone" };
  }
  throw new Error(`Could not save the preferences (${error.code})`);
}
