import type { Metadata } from "next";
import { Suspense } from "react";

import { resetPassword } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/auth-form";
import { AuthPage } from "@/features/auth/auth-page";
import { PASSWORD_MIN } from "@/features/auth/schema";

export const metadata: Metadata = {
  title: "Choose a new password",
  // The address holds a one-time token; never pass it to another site.
  referrer: "same-origin",
};

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <AuthPage
      title="Choose a new password"
      links={[
        { label: "Request a new link", href: "/forgot-password" },
        { label: "Back to log in", href: "/login" },
      ]}
    >
      <Suspense fallback={<p className="type-body text-muted-foreground">Checking your link</p>}>
        <ResetForm searchParams={searchParams} />
      </Suspense>
    </AuthPage>
  );
}

async function ResetForm({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token, error } = await searchParams;
  if (typeof token !== "string" || !token || error) {
    return <p className="type-body text-pretty">This reset link is missing, expired or already used. Request a new one below.</p>;
  }
  return (
    <AuthForm
      action={resetPassword}
      hidden={{ token }}
      submitLabel="Save new password"
      pendingLabel="Saving"
      fields={[{ name: "password", label: "New password", type: "password", autoComplete: "new-password", hint: `At least ${PASSWORD_MIN} characters.` }]}
    />
  );
}
