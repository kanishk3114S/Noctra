import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Panel, PanelHeader, PanelTitle } from "@/components/shared/panel";
import { RegionError, RegionLoading } from "@/components/shared/region-state";
import { buttonVariants } from "@/components/ui/button";
import { getOrCreateProfile } from "@/features/profile/profile";
import { wholeDays } from "@/features/sleep/day-track";
import { FirstNight } from "@/features/sleep/first-night";
import { LogSleep } from "@/features/sleep/log-sleep";
import { SessionList } from "@/features/sleep/session-list";
import { listSessions } from "@/features/sleep/sessions";
import { attempt } from "@/lib/attempt";

export const metadata: Metadata = { title: "Sleep" };

const PER_PAGE = 30;

type SearchParams = PageProps<"/sleep">["searchParams"];

export default function SleepPage({ searchParams }: PageProps<"/sleep">) {
  return (
    <>
      <PageHeader title="Sleep" description="Every night and nap you record">
        <LogSleep />
      </PageHeader>
      <Suspense fallback={<RegionLoading label="your sleep history" className="h-96" />}>
        <History searchParams={searchParams} />
      </Suspense>
    </>
  );
}

/** The end of the last sleep on the previous page. Anything unreadable means the first page. */
async function readCursor(searchParams: SearchParams): Promise<string | undefined> {
  const { before } = await searchParams;
  const time = typeof before === "string" ? Date.parse(before) : NaN;
  return Number.isNaN(time) ? undefined : new Date(time).toISOString();
}

async function loadHistory(before: string | undefined) {
  "use cache: private";
  cacheLife("personal");
  return Promise.all([listSessions({ before, limit: PER_PAGE }), getOrCreateProfile()]);
}

async function History({ searchParams }: { searchParams: SearchParams }) {
  const before = await readCursor(searchParams);
  const loaded = await attempt(() => loadHistory(before));
  if (!loaded) return <RegionError title="Your sleep history couldn't load" />;

  const [{ sessions: page, hasMore }, profile] = loaded;
  // Every sleep of a day stays together, on this page or on the next.
  const sessions = wholeDays(page, hasMore);
  if (sessions.length === 0 && !before) return <FirstNight target={profile.sleep_target_minutes} timezone={profile.timezone} />;

  const last = sessions.at(-1);
  return (
    <Panel aria-labelledby="history-title" className="animate-rise">
      <PanelHeader>
        <PanelTitle id="history-title">History</PanelTitle>
        <p className="type-label text-muted-foreground">Newest first, by the day you woke up</p>
      </PanelHeader>
      {sessions.length > 0 ? <SessionList sessions={sessions} /> : <p className="type-body border-t py-4 text-muted-foreground">Nothing older than this.</p>}
      {before || hasMore ? (
        <nav aria-label="History pages" className="flex flex-wrap gap-3 border-t pt-5">
          {before ? (
            <Link href="/sleep" prefetch className={buttonVariants({ variant: "secondary" })}>
              Back to newest
            </Link>
          ) : null}
          {hasMore && last ? (
            <Link prefetch href={{ pathname: "/sleep", query: { before: new Date(last.end_at).toISOString() } }} className={buttonVariants({ variant: "secondary" })}>
              Older sleep
            </Link>
          ) : null}
        </nav>
      ) : null}
    </Panel>
  );
}
