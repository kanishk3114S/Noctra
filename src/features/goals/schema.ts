import { z } from "zod";

import { NOTE_MAX } from "@/features/sleep/note";

import { amountProblem, DESCRIPTION_MAX, GOAL_COLORS, GOAL_ICONS, NAME_MAX, UNIT_MAX } from "./goal";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters.`)
    .transform((text) => text || null);

/** A new goal, or every editable field of an existing one. */
export const goalInputSchema = z
  .strictObject({
    name: z.string().trim().min(1, "Give your goal a name.").max(NAME_MAX, `Use at most ${NAME_MAX} characters.`),
    description: optionalText(DESCRIPTION_MAX),
    icon: z.enum(GOAL_ICONS),
    color: z.enum(GOAL_COLORS),
    trackingType: z.enum(["boolean", "duration", "count"]),
    target: z.number("Set a daily target.").nullable(),
    unit: optionalText(UNIT_MAX),
  })
  .superRefine(({ trackingType, target }, context) => {
    if (trackingType === "boolean") return;
    const problem = target ? amountProblem(trackingType, target) : "Set a daily target above zero.";
    if (problem) context.addIssue({ code: "custom", path: ["target"], message: problem });
  });

export type GoalInput = z.input<typeof goalInputSchema>;
export type ValidGoalInput = z.output<typeof goalInputSchema>;

export const archiveSchema = z.strictObject({ archived: z.boolean() });

/** Whether the amount suits the goal is checked once the goal is known. */
export const entryInputSchema = z.strictObject({
  value: z.number("Enter an amount."),
  /** Left out by the one-tap buttons, which keep any note already there. */
  note: optionalText(NOTE_MAX).optional(),
});

export type ValidEntryInput = z.output<typeof entryInputSchema>;
