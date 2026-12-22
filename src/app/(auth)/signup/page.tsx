import type { Metadata } from "next";

import { signUp } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/auth-form";
import { AuthPage } from "@/features/auth/auth-page";
import { PASSWORD_MIN } from "@/features/auth/schema";

export const metadata: Metadata = { title: "Create an account" };

export default function SignupPage() {
  return (
    <AuthPage title="Create an account" signedOutOnly links={[{ text: "Already have an account?", label: "Log in", href: "/login" }]}>
      <AuthForm
        action={signUp}
        submitLabel="Create account"
        pendingLabel="Creating account"
        fields={[
          { name: "name", label: "Name", type: "text", autoComplete: "name" },
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password", type: "password", autoComplete: "new-password", hint: `At least ${PASSWORD_MIN} characters.` },
        ]}
      />
    </AuthPage>
  );
}
