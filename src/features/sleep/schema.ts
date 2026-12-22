import { z } from "zod";

import { isTimeZone } from "@/lib/dates/time-zone";

import { NOTE_MAX } from "./note";

/** The shape of a saved or edited sleep. Whether the times make sense is `resolveSession`'s job. */
export const sleepInputSchema = z.strictObject({
  sleepDate: z.string(),
  bedtime: z.string(),
  waking: z.string(),
  timezone: z.string().max(64).refine(isTimeZone, "Choose a timezone from the list."),
  type: z.enum(["main", "nap"]),
  quality: z.int().min(1).max(5).nullable(),
  note: z
    .string()
    .trim()
    .max(NOTE_MAX, `Use at most ${NOTE_MAX} characters.`)
    .transform((note) => note || null),
});

export type SleepInput = z.input<typeof sleepInputSchema>;
export type ValidSleepInput = z.output<typeof sleepInputSchema>;
