import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Panel, PanelHeader, PanelTitle } from "@/components/shared/panel";
import { RegionError, RegionLoading } from "@/components/shared/region-state";
import { Button } from "@/components/ui/button";
import { logOut } from "@/features/auth/actions";
import { getAvatarId, getOrCreateProfile, readProfile } from "@/features/profile/profile";
import { AvatarField } from "@/features/settings/avatar-field";
import { ChangePassword } from "@/features/settings/change-password";
import { DeleteAccount } from "@/features/settings/delete-account";
import { PreferencesForm } from "@/features/settings/preferences-form";
import { ProfileForm } from "@/features/settings/profile-form";
import { attempt } from "@/lib/attempt";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <div className="stagger flex max-w-2xl flex-col gap-8">
        <Suspense fallback={<RegionLoading label="your profile" className="h-[40rem]" />}>
          <ProfileSettings />
        </Suspense>
        <Suspense fallback={<RegionLoading label="your preferences" className="h-96" />}>
          <Preferences />
        </Suspense>
        <Suspense fallback={<RegionLoading label="your account" className="h-80" />}>
          <Account />
        </Suspense>
      </div>
    </>
  );
}

async function loadProfile() {
  "use cache: private";
  cacheLife("personal");
  return Promise.all([getOrCreateProfile(), getAvatarId()]);
}

async function ProfileSettings() {
  const loaded = await attempt(loadProfile);
  if (!loaded) return <RegionError title="Your profile couldn't load" />;
  const [profile, avatarId] = loaded;
  return (
    <Panel aria-labelledby="profile-title">
      <PanelHeader>
        <PanelTitle id="profile-title">Profile</PanelTitle>
      </PanelHeader>
      <div className="grid gap-6">
        <AvatarField id={avatarId} name={profile.display_name} />
        <ProfileForm
          initial={{
            name: profile.display_name,
            username: profile.username ?? "",
            bio: profile.bio ?? "",
            isPublic: profile.is_public,
            sharesNotes: profile.shares_notes,
            sharesGoals: profile.shares_goals,
            allowsComments: profile.allows_comments,
          }}
        />
      </div>
    </Panel>
  );
}

/** Fails on its own, so logging out and deleting the account keep working. */
async function Preferences() {
  const profile = await attempt(readProfile);
  if (!profile) return <RegionError title="Your preferences couldn't load" />;
  return (
    <Panel aria-labelledby="preferences-title">
      <PanelHeader>
        <PanelTitle id="preferences-title">Preferences</PanelTitle>
      </PanelHeader>
      <PreferencesForm initial={{ sleepTarget: profile.sleep_target_minutes, timezone: profile.timezone }} />
    </Panel>
  );
}

async function readUser() {
  "use cache: private";
  cacheLife("personal");
  return requireUser();
}

async function Account() {
  const { email } = await readUser();
  return (
    <Panel aria-labelledby="account-title">
      <PanelHeader>
        <PanelTitle id="account-title">Account</PanelTitle>
        <p className="type-body min-w-0 wrap-anywhere text-muted-foreground">{email}</p>
      </PanelHeader>
      <div className="flex flex-wrap gap-3 border-t py-5">
        <ChangePassword />
        <form action={logOut}>
          <Button type="submit" variant="secondary">
            Log out
          </Button>
        </form>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t pt-5">
        <p className="type-body max-w-sm text-pretty text-muted-foreground">Deleting your account removes your login and everything you recorded. You can download it first from <Link href="/insights" className="text-foreground underline decoration-input underline-offset-4 hover:decoration-foreground">Insights</Link>.</p>
        <DeleteAccount email={email} />
      </div>
    </Panel>
  );
}
