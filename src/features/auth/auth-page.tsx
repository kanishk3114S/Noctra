import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { isAuthConfigured } from "@/lib/auth/server";
import { getSessionUser } from "@/lib/auth/session";

import { NOT_CONFIGURED } from "./messages";

type AuthPageProps = {
  title: string;
  description?: string;
  children: React.ReactNode;
  links: { text?: string; label: string; href: string }[];
  /** Someone already signed in has no use for the login and signup screens. */
  signedOutOnly?: boolean;
};

export function AuthPage({ title, description, children, links, signedOutOnly = false }: AuthPageProps) {
  return (
    <>
      <h1 className="type-title">{title}</h1>
      {description ? <p className="type-body mt-1 text-pretty text-muted-foreground">{description}</p> : null}
      <Suspense>
        <SetupNotice />
        {signedOutOnly ? <LeaveIfSignedIn /> : null}
      </Suspense>
      <div className="mt-6">{children}</div>
      <ul className="type-body mt-6 flex flex-col gap-1 text-muted-foreground">
        {links.map(({ text, label, href }) => (
          <li key={href}>
            {text}{" "}
            <Link href={href} className="inline-block py-1 text-foreground underline decoration-input underline-offset-4 hover:decoration-foreground">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

async function SetupNotice() {
  // Checked per request: the values may arrive after the build.
  await connection();
  if (isAuthConfigured()) return null;
  return (
    <p className="type-body mt-4 rounded-md border bg-surface px-4 py-3 text-pretty">
      {NOT_CONFIGURED}
      {process.env.NODE_ENV === "development" ? " Add the Neon values listed in .env.example to .env.local, then restart." : null}
    </p>
  );
}

async function LeaveIfSignedIn() {
  if (await getSessionUser()) redirect("/dashboard");
  return null;
}
