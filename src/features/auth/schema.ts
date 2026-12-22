import { z } from "zod";

/** Better Auth's own limits, checked here so the message is immediate and plain. */
export const PASSWORD_MIN = 8;
const PASSWORD_MAX = 128;

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."));
const newPassword = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
  .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`);

export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password.") });

export const signupSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(80, "Use at most 80 characters."),
  email,
  password: newPassword,
});

export const forgotPasswordSchema = z.object({ email });

const currentPassword = z.string().min(1, "Enter your current password.");

export const changePasswordSchema = z
  .object({ currentPassword, newPassword })
  .refine((input) => input.currentPassword !== input.newPassword, { path: ["newPassword"], message: "Choose one you aren't using now." });

export const deleteAccountSchema = z.object({ password: currentPassword });

export const resetPasswordSchema = z.object({ token: z.string().min(1), password: newPassword });
