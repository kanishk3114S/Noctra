import type { Metadata } from "next";

import { AuthPage } from "@/features/auth/auth-page";

export const metadata: Metadata = { title: "Account deleted" };

export default function AccountDeletedPage() {
  return (
    <AuthPage
      title="Your account is deleted"
      signedOutOnly
      links={[
        { label: "Go to the home page", href: "/" },
        { text: "Changed your mind?", label: "Start again", href: "/signup" },
      ]}
    >
      <p className="type-body text-pretty text-muted-foreground">Your login, your sleep and your goals are gone from NOCTRA. Thanks for trying it.</p>
    </AuthPage>
  );
}
