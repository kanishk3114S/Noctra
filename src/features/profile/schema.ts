import { z } from "zod";

import { MINUTES_PER_DAY, MINUTES_PER_HOUR } from "@/lib/dates/minutes";
import { isTimeZone } from "@/lib/dates/time-zone";

export const DISPLAY_NAME_MAX = 80;
const TARGET_PROBLEM = "Choose a target between 1 and 24 hours.";

export const preferencesSchema = z.strictObject({
  name: z.string().trim().min(1, "Enter your name.").max(DISPLAY_NAME_MAX, `Use at most ${DISPLAY_NAME_MAX} characters.`),
  sleepTarget: z.int(TARGET_PROBLEM).min(MINUTES_PER_HOUR, TARGET_PROBLEM).max(MINUTES_PER_DAY, TARGET_PROBLEM),
  /** Null follows whatever device is used. */
  timezone: z.string().max(64).refine(isTimeZone, "Choose a timezone from the list.").nullable(),
});

export type Preferences = z.output<typeof preferencesSchema>;
