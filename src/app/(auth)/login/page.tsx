import type { Metadata } from "next";

import { logIn } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/auth-form";
import { AuthPage } from "@/features/auth/auth-page";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <AuthPage
      title="Log in"
      signedOutOnly
      links={[
        { label: "Forgot your password?", href: "/forgot-password" },
        { text: "New to NOCTRA?", label: "Create an account", href: "/signup" },
      ]}
    >
      <AuthForm
        action={logIn}
        submitLabel="Log in"
        pendingLabel="Logging in"
        fields={[
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
        ]}
      />
    </AuthPage>
  );
}
