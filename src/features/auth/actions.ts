"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getAuth, isAuthConfigured } from "@/lib/auth/server";
import { requireUser } from "@/lib/auth/session";
import { forgetToken, getDataApi } from "@/lib/data-api/client";

import { describeAuthError, isWrongPassword, NOT_CONFIGURED } from "./messages";
import { changePasswordSchema, deleteAccountSchema, forgotPasswordSchema, loginSchema, resetPasswordSchema, signupSchema } from "./schema";

export type AuthFormState = {
  status: "idle" | "error" | "done";
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** Sent back so a failed attempt keeps what was typed. Never holds a password. */
  values?: Record<string, string>;
};

const AUTH_COOKIE_PREFIX = "__Secure-neon-auth";

function failure(formData: FormData, rest: Pick<AuthFormState, "message" | "fieldErrors">): AuthFormState {
  const values: Record<string, string> = {};
  for (const name of ["name", "email"]) {
    const value = formData.get(name);
    if (typeof value === "string") values[name] = value;
  }
  return { status: "error", values, ...rest };
}

/** Validates the form, then runs the action only when auth can work at all. */
async function withValidForm<Schema extends z.ZodType>(
  schema: Schema,
  formData: FormData,
  run: (input: z.infer<Schema>) => Promise<AuthFormState>,
): Promise<AuthFormState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError<unknown>(parsed.error);
    return failure(formData, { fieldErrors });
  }
  if (!isAuthConfigured()) return failure(formData, { message: NOT_CONFIGURED });
  return run(parsed.data);
}

export async function logIn(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  return withValidForm(loginSchema, formData, async (input) => {
    const { error } = await getAuth().signIn.email(input);
    if (error) return failure(formData, { message: describeAuthError(error) });
    redirect("/dashboard");
  });
}

export async function signUp(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  return withValidForm(signupSchema, formData, async (input) => {
    const { data, error } = await getAuth().signUp.email(input);
    if (error) return failure(formData, { message: describeAuthError(error) });
    // No session token means the project requires a confirmed email address.
    if (!data?.token) {
      return { status: "done", message: "Your account is ready. Confirm your email address, then log in." };
    }
    redirect("/dashboard");
  });
}

export async function requestPasswordReset(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  return withValidForm(forgotPasswordSchema, formData, async ({ email }) => {
    // Next.js has already checked this origin against the host, and Neon only
    // accepts redirects to the project's trusted domains.
    const origin = (await headers()).get("origin");
    if (!origin) return failure(formData, { message: "Reload the page and try again." });
    const { error } = await getAuth().requestPasswordReset({ email, redirectTo: `${origin}/reset-password` });
    if (error && (error.status === 429 || error.status >= 500)) {
      return failure(formData, { message: describeAuthError(error) });
    }
    // The same answer whether or not the account exists.
    return { status: "done", message: "If that email has an account, a reset link is on its way. It works for one hour." };
  });
}

export async function resetPassword(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  return withValidForm(resetPasswordSchema, formData, async ({ token, password }) => {
    const { error } = await getAuth().resetPassword({ token, newPassword: password });
    if (error) return failure(formData, { message: describeAuthError(error) });
    return { status: "done", message: "Your password is changed. Log in with the new one." };
  });
}

/** Signed-in people only: the current password is asked for again, and wrong ones are named on their field. */
export async function changePassword(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  return withValidForm(changePasswordSchema, formData, async (input) => {
    await requireUser();
    const { error } = await getAuth().changePassword({ ...input, revokeOtherSessions: true });
    if (error) return isWrongPassword(error) ? wrongPassword(formData, "currentPassword") : failure(formData, { message: describeAuthError(error) });
    return { status: "done", message: "Your password is changed." };
  });
}

/** Removes the login and every row that belongs to it, in one database transaction. */
export async function deleteAccount(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  return withValidForm(deleteAccountSchema, formData, async ({ password }) => {
    const { email } = await requireUser();
    // Logging in again is how Neon checks a password. An unlocked laptop isn't enough to delete everything.
    const { error } = await getAuth().signIn.email({ email, password });
    if (error) return isWrongPassword(error) ? wrongPassword(formData, "password") : failure(formData, { message: describeAuthError(error) });

    const { error: failed } = await getDataApi().rpc("delete_account");
    if (failed) {
      console.error(`Could not delete the account (${failed.code})`);
      return failure(formData, { message: "Your account couldn't be deleted, and nothing was removed. Try again in a moment." });
    }
    await clearAuthCookies();
    redirect("/account-deleted");
  });
}

const wrongPassword = (formData: FormData, field: string) => failure(formData, { fieldErrors: { [field]: ["That isn't your current password."] } });

async function clearAuthCookies() {
  await forgetToken();
  const store = await cookies();
  for (const { name } of store.getAll()) {
    if (name.startsWith(AUTH_COOKIE_PREFIX)) store.set(name, "", { path: "/", maxAge: 0, secure: true, httpOnly: true });
  }
}

export async function logOut() {
  if (isAuthConfigured()) {
    try {
      await getAuth().signOut();
    } catch (error) {
      // The name only: a message could carry the request, cookies included.
      console.error(`Neon Auth could not end the session (${error instanceof Error ? error.name : "unknown"})`);
    }
  }
  // Neon clears these too, but logging out must work here even if Neon is down.
  await clearAuthCookies();
  redirect("/login");
}
