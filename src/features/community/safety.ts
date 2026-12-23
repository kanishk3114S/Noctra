import { z } from "zod";

import { isUsername } from "@/features/profile/about";

/** Matches the check constraint on reports.reason. */
const REASONS = ["spam", "abuse", "sexual", "danger", "other"] as const;
export type ReportReason = (typeof REASONS)[number];

export const REASON_LABELS: Record<ReportReason, string> = {
  spam: "Spam or advertising",
  abuse: "Harassment or hate",
  sexual: "Sexual content",
  danger: "Dangerous advice or self-harm",
  other: "Something else",
};

export const REPORT_REASONS = REASONS.map((value) => ({ value, label: REASON_LABELS[value] }));

/** Matches the check constraint on reports.details. */
export const DETAILS_MAX = 500;

/** A person, by their profile's address or by a comment they wrote. A private person has only the second. */
const targetShape = { username: z.string().refine(isUsername).nullable(), commentId: z.uuid().nullable() };
const namesOne = ({ username, commentId }: { username: string | null; commentId: string | null }) => (username === null) !== (commentId === null);
const ONE_TARGET = { message: "Choose one profile or one comment." };

export const blockSchema = z.strictObject(targetShape).refine(namesOne, ONE_TARGET);
export type SafetyTarget = z.output<typeof blockSchema>;

export const reportSchema = z
  .strictObject({
    ...targetShape,
    reason: z.enum(REASONS, "Choose what is wrong."),
    details: z
      .string()
      .trim()
      .max(DETAILS_MAX, `Use at most ${DETAILS_MAX} characters.`)
      .transform((details) => details || null),
  })
  .refine(namesOne, ONE_TARGET);
export type ValidReport = z.output<typeof reportSchema>;

export const reviewSchema = z.strictObject({ decision: z.enum(["dismiss", "remove", "hide"]) });
export type ReportDecision = z.output<typeof reviewSchema>["decision"];
