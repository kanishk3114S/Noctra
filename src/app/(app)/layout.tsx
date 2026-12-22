import { Suspense } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { KeepFresh } from "@/components/layout/keep-fresh";
import { requireUser } from "@/lib/auth/session";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      <Suspense>
        <SessionCheck />
      </Suspense>
      <Suspense>
        <KeepFresh />
      </Suspense>
      {children}
    </AppShell>
  );
}

/** A second check behind the proxy, so a proxy mistake alone can't open the app. */
async function SessionCheck() {
  await requireUser();
  return null;
}
