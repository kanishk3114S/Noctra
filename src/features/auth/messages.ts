type AuthError = { code?: string; message?: string; status?: number };

export const NOT_CONFIGURED = "Sign-in isn't set up on this server yet.";
const UNAVAILABLE = "We couldn't reach the sign-in service. Try again in a moment.";

/** The SDK maps some of these codes and passes others on as the server sent them. */
export const isWrongPassword = ({ code = "" }: AuthError) => /^(invalid_credentials|invalid_password|invalid_email_or_password)$/i.test(code);

/** Turns an SDK error into something a person can act on. Never shows the raw error. */
export function describeAuthError(error: AuthError): string {
  const { code = "", message = "", status = 0 } = error;
  if (code === "invalid_credentials" || code === "user_not_found") return "That email and password don't match an account.";
  // Newer Better Auth versions send a code the SDK doesn't map, so check the text too.
  if (code === "user_already_exists" || code === "email_exists" || /already exists/i.test(message)) {
    return "An account with this email already exists. Log in instead.";
  }
  if (code === "email_not_confirmed") return "Confirm your email address first, then log in.";
  if (code === "bad_jwt") return "This reset link has expired or was already used. Request a new one.";
  if (code === "weak_password") return "Choose a different password. This one doesn't meet the length rules.";
  if (status === 429) return "Too many attempts. Wait a minute, then try again.";
  if (code.startsWith("NETWORK_") || status >= 500) return UNAVAILABLE;
  return "That didn't work. Check what you entered and try again.";
}
