import { Suspense } from "react";

import { getOrCreateProfile } from "@/features/profile/profile";
import { attempt } from "@/lib/attempt";

import { SleepDialog } from "./sleep-dialog";

const LABEL = "Log sleep";

/** The page's main action. Works at once, and even when the profile can't load, in the device's timezone. */
export function LogSleep() {
  return (
    <Suspense fallback={<SleepDialog label={LABEL} />}>
      <InChosenTimezone />
    </Suspense>
  );
}

async function InChosenTimezone() {
  const profile = await attempt(getOrCreateProfile);
  return <SleepDialog label={LABEL} timezone={profile?.timezone} />;
}
