import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Panel, PanelHeader, PanelTitle } from "@/components/shared/panel";
import { RegionError, RegionLoading } from "@/components/shared/region-state";
import { StatStrip } from "@/components/shared/stat-strip";
import { TodayLabel } from "@/components/shared/today-label";
import { countOpenReports } from "@/features/community/moderation";
import { NewComments } from "@/features/community/new-comments";
import { listNewComments } from "@/features/community/people";
import { GoalList } from "@/features/goals/goal-list";
import { GoalStarters } from "@/features/goals/goal-starters";
import { listRecentEntries } from "@/features/goals/goals";
import { loadGoalList } from "@/features/goals/load-goal-list";
import { RecentActivity } from "@/features/overview/recent-activity";
import { getOrCreateProfile } from "@/features/profile/profile";
import { FirstNight } from "@/features/sleep/first-night";
import { LatestDays } from "@/features/sleep/latest-days";
import { LogSleep } from "@/features/sleep/log-sleep";
import { wholeDays } from "@/features/sleep/day-track";
import { yearWithEdges } from "@/features/sleep/days";
import { formatDuration } from "@/features/sleep/night";
import { listSessions, listSleepDays } from "@/features/sleep/sessions";
import { SleepCalendar } from "@/features/sleep/sleep-calendar";
import { SleepMoon } from "@/features/sleep/sleep-moon";
import { plural, yearStats } from "@/features/sleep/year-stats";
import type { NewComment, SleepSession } from "@/db/types";
import { requireUser } from "@/lib/auth/session";
import { attempt } from "@/lib/attempt";
import { addDays } from "@/lib/dates/local-date";
import { toLocalTime } from "@/lib/dates/time-zone";

export const metadata: Metadata = { title: "Overview" };

const RECENT = 5;
/** Enough for about a week of split sleep. */
const LATEST_SLEEPS = 20;
const GOALS_SHOWN = 5;

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Overview" description={<TodayLabel />}>
        <LogSleep />
      </PageHeader>
      <Suspense fallback={<RegionLoading label="your sleep" className="h-[36rem]" />}>
        <SleepOverview />
      </Suspense>
    </>
  );
}

/** Comments and reports are extra: when they fail, sleep still shows. */
async function loadExtra<T>(load: () => Promise<T>, otherwise: T): Promise<T> {
  try {
    return await load();
  } catch (error) {
    unstable_rethrow(error);
    console.error(error);
    return otherwise;
  }
}

async function loadOverview() {
  "use cache: private";
  cacheLife("personal");
  await requireUser();
  const now = new Date();
  // Yesterday in UTC is never later than the user's own date, wherever they are.
  const firstYear = addDays(now.toISOString().slice(0, 10), -1).slice(0, 4);
  const [profile, days, { sessions: latest, hasMore }, news, openReports] = await Promise.all([getOrCreateProfile(), listSleepDays(yearWithEdges(firstYear).start), listSessions({ limit: LATEST_SLEEPS }), loadExtra<NewComment[]>(listNewComments, []), loadExtra(countOpenReports, null)]);
  const sessions = wholeDays(latest, hasMore);
  const { timezone, sleep_target_minutes: target } = profile;
  // Where they last slept stands in for a chosen timezone. Without any sleep there is nothing to misdate.
  const year = Number(toLocalTime(now, timezone ?? sessions.at(0)?.timezone ?? "UTC").date.slice(0, 4));
  return { news, openReports, username: profile.username, target, timezone, days, sessions, year, firstYear: Number(firstYear) };
}

async function loadGoalsAndActivity() {
  "use cache: private";
  cacheLife("personal");
  return Promise.all([loadGoalList(), listRecentEntries(RECENT)]);
}
type GoalsLoad = Promise<Awaited<ReturnType<typeof loadGoalsAndActivity>> | null>;

async function SleepOverview() {
  // Started together with sleep, but shown on its own: goals never hold sleep up.
  const goals = attempt(loadGoalsAndActivity);
  goals.catch(() => {});
  const loaded = await attempt(loadOverview);
  if (!loaded) return <RegionError title="Your sleep couldn't load" />;

  const { news, openReports, username, target, timezone, days, sessions, year, firstYear } = loaded;
  return (
    <div className="stagger flex flex-col gap-8">
      {openReports ? (
        <p className="type-body border bg-surface px-4 py-3">
          <Link href="/reports" prefetch className="font-semibold underline decoration-input underline-offset-4 hover:decoration-foreground">
            {plural(openReports, "open report")} to review
          </Link>
        </p>
      ) : null}
      {news.length > 0 ? <NewComments comments={news} username={username} /> : null}
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:pb-10">
        <SleepMoon days={days} target={target} />
        {sessions.length > 0 ? <LatestDays sessions={sessions} target={target} /> : <FirstNight target={target} timezone={timezone} />}
      </div>

      <StatStrip label="Sleep statistics" stats={yearStats(year, days, target)} />

      <Panel aria-labelledby="calendar-title">
        <PanelHeader>
          <PanelTitle id="calendar-title">Sleep calendar</PanelTitle>
          <p className="type-label text-muted-foreground">Against a target of {formatDuration(target)} a day</p>
        </PanelHeader>
        <SleepCalendar days={days} firstYear={firstYear} target={target} timezone={timezone} />
      </Panel>

      <Suspense fallback={<RegionLoading label="your goals" className="h-80" />}>
        <GoalsAndActivity sessions={sessions} loading={goals} />
      </Suspense>
    </div>
  );
}

/** Fails on its own, so goals never take sleep down. */
async function GoalsAndActivity({ sessions, loading }: { sessions: readonly SleepSession[]; loading: GoalsLoad }) {
  const loaded = await loading;
  const [{ active, archived, days }, entries] = loaded ?? [{ active: [], archived: [], days: [] }, []];
  return (
    <>
      {loaded ? (
        <Panel aria-labelledby="goals-title">
          <PanelHeader>
            <PanelTitle id="goals-title">Goals</PanelTitle>
            <Link href="/goals" className="type-label underline decoration-input underline-offset-4 hover:decoration-foreground">
              {active.length > GOALS_SHOWN ? `All ${active.length} goals` : "Manage goals"}
            </Link>
          </PanelHeader>
          {active.length > 0 ? <GoalList goals={active.slice(0, GOALS_SHOWN)} days={days} /> : <GoalStarters />}
        </Panel>
      ) : (
        <RegionError title="Your goals couldn't load" />
      )}
      <RecentActivity sessions={sessions} entries={entries} goals={[...active, ...archived]} limit={RECENT} />
    </>
  );
}
