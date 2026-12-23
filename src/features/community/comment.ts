import { z } from "zod";

/** Matches the check constraint on comments.body. */
export const COMMENT_MAX = 1000;

export const commentSchema = z.strictObject({
  body: z.string().trim().min(1, "Write something first.").max(COMMENT_MAX, `Use at most ${COMMENT_MAX} characters.`),
  /** The night it is about, or null for the profile as a whole. */
  sessionId: z.uuid().nullable(),
});

export type ValidComment = z.output<typeof commentSchema>;

export const seenSchema = z.strictObject({ until: z.iso.datetime({ offset: true }) });
