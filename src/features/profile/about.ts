import { z } from "zod";

import { DISPLAY_NAME_MAX } from "./schema";

export const BIO_MAX = 280;
export const USERNAME_MAX = 24;

/** The same rule as the check constraint on profiles.username. */
const USERNAME = /^[a-z0-9_]{3,24}$/;
export const isUsername = (text: string) => USERNAME.test(text);

/** Who someone is on NOCTRA, and what others may see of it. */
export const aboutSchema = z
  .strictObject({
    name: z.string().trim().min(1, "Enter your name.").max(DISPLAY_NAME_MAX, `Use at most ${DISPLAY_NAME_MAX} characters.`),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .refine((name) => name === "" || isUsername(name), "Use 3 to 24 letters, numbers or underscores.")
      .transform((name) => name || null),
    bio: z
      .string()
      .trim()
      .max(BIO_MAX, `Use at most ${BIO_MAX} characters.`)
      .transform((bio) => bio || null),
    isPublic: z.boolean(),
    sharesNotes: z.boolean(),
    sharesGoals: z.boolean(),
    allowsComments: z.boolean(),
  })
  .refine(({ isPublic, username }) => !isPublic || username !== null, { path: ["username"], message: "Choose a username first. It becomes your profile's address." });

export type AboutInput = z.input<typeof aboutSchema>;
export type About = z.output<typeof aboutSchema>;

/** A square JPEG this wide is sharp at every size the app shows. */
export const AVATAR_PIXELS = 320;
/** Matches the check constraint on avatars.image, which counts base64. */
export const AVATAR_MAX_BYTES = 90_000;

/** Goes by the file's own first bytes: anyone can write any type in a header. */
export const isJpeg = (bytes: Uint8Array) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
