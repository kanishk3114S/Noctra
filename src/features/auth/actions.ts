"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getAuth, isAuthConfigured } from "@/lib/auth/server";

import { describeAuthError, NOT_CONFIGURED } from "./messages";
import { forgotPasswordSchema, loginSchema, resetPasswordSchema, signupSchema } from "./schema";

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

export async function logOut() {
  if (isAuthConfigured()) await getAuth().signOut();
  // Neon clears these too, but logging out must work here even if Neon is down.
  const store = await cookies();
  for (const { name } of store.getAll()) {
    if (name.startsWith(AUTH_COOKIE_PREFIX)) store.set(name, "", { path: "/", maxAge: 0, secure: true, httpOnly: true });
  }
  redirect("/login");
}
