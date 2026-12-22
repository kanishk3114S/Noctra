import type { Metadata } from "next";
import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Panel, PanelHeader, PanelTitle } from "@/components/shared/panel";
import { Button } from "@/components/ui/button";
import type { Profile } from "@/db/types";
import { logOut } from "@/features/auth/actions";
import { getOrCreateProfile } from "@/features/profile/profile";
import { formatDuration } from "@/features/sleep/night";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Settings" };

type Row = { name: string; value: string };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <div className="flex max-w-2xl flex-col gap-4">
        <Panel>
          <PanelHeader>
            <PanelTitle>Account</PanelTitle>
          </PanelHeader>
          <Suspense fallback={<Rows rows={[{ name: "Email", value: "Loading" }]} />}>
            <AccountRows />
          </Suspense>
          <form action={logOut} className="border-t pt-4">
            <Button type="submit" variant="secondary">
              Log out
            </Button>
          </form>
        </Panel>
        <Panel>
          <PanelHeader>
            <PanelTitle>Preferences</PanelTitle>
          </PanelHeader>
          <Suspense fallback={<Rows rows={[{ name: "Sleep target", value: "Loading" }]} />}>
            <PreferenceRows />
          </Suspense>
        </Panel>
      </div>
    </>
  );
}

async function AccountRows() {
  const { email } = await requireUser();
  return <Rows rows={[{ name: "Email", value: email }]} />;
}

async function PreferenceRows() {
  let profile: Profile;
  try {
    profile = await getOrCreateProfile();
  } catch (error) {
    unstable_rethrow(error);
    console.error(error);
    // Contained here so the account panel, and logging out, keep working.
    return <p className="type-body text-muted-foreground">Your preferences couldn&apos;t load. Reload the page to try again.</p>;
  }
  return (
    <Rows
      rows={[
        { name: "Name", value: profile.display_name },
        { name: "Sleep target", value: formatDuration(profile.sleep_target_minutes) },
        { name: "Timezone", value: profile.timezone?.replaceAll("_", " ") ?? "Set when you first log sleep" },
        { name: "Week starts on", value: "Sunday" },
        { name: "Theme", value: "Midnight" },
      ]}
    />
  );
}

function Rows({ rows }: { rows: Row[] }) {
  return (
    <dl>
      {rows.map(({ name, value }) => (
        <div key={name} className="type-body flex items-center justify-between gap-4 border-t py-3">
          <dt className="shrink-0 text-muted-foreground">{name}</dt>
          <dd className="min-w-0 truncate">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
