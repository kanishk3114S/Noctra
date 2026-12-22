import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Panel, PanelHeader, PanelTitle } from "@/components/shared/panel";
import { RegionError, RegionLoading } from "@/components/shared/region-state";
import { StatStrip } from "@/components/shared/stat-strip";
import { TodayLabel } from "@/components/shared/today-label";
import { GoalList } from "@/features/goals/goal-list";
import { GoalStarters } from "@/features/goals/goal-starters";
import { listRecentEntries } from "@/features/goals/goals";
import { loadGoalList } from "@/features/goals/load-goal-list";
import { RecentActivity } from "@/features/overview/recent-activity";
import { getOrCreateProfile } from "@/features/profile/profile";
import { FirstNight } from "@/features/sleep/first-night";
import { LatestSleep } from "@/features/sleep/latest-sleep";
import { yearWithEdges } from "@/features/sleep/days";
import { formatDuration } from "@/features/sleep/night";
import { listSessions, listSleepDays } from "@/features/sleep/sessions";
import { SleepCalendar } from "@/features/sleep/sleep-calendar";
import { SleepDialog } from "@/features/sleep/sleep-dialog";
import { YearMoon } from "@/features/sleep/year-moon";
import { yearStats } from "@/features/sleep/year-stats";
import type { SleepSession } from "@/db/types";
import { requireUser } from "@/lib/auth/session";
import { attempt } from "@/lib/attempt";
import { addDays } from "@/lib/dates/local-date";
import { toLocalTime } from "@/lib/dates/time-zone";

export const metadata: Metadata = { title: "Overview" };

const RECENT = 5;
const GOALS_SHOWN = 5;

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Overview" description={<TodayLabel />}>
        <SleepDialog label="Log sleep" />
      </PageHeader>
      <Suspense fallback={<RegionLoading label="your sleep" className="h-[36rem]" />}>
        <SleepOverview />
      </Suspense>
    </>
  );
}

async function loadOverview() {
  await requireUser();
  const now = new Date();
  // Yesterday in UTC is never later than the user's own date, wherever they are.
  const firstYear = addDays(now.toISOString().slice(0, 10), -1).slice(0, 4);
  const [profile, days, { sessions }] = await Promise.all([getOrCreateProfile(), listSleepDays(yearWithEdges(firstYear).start), listSessions({ limit: RECENT })]);
  // The timezone is stored with the first sleep, so without one there is nothing to misdate.
  const year = Number(toLocalTime(now, profile.timezone ?? "UTC").date.slice(0, 4));
  return { target: profile.sleep_target_minutes, days, sessions, year, firstYear: Number(firstYear) };
}

async function SleepOverview() {
  const loaded = await attempt(loadOverview);
  if (!loaded) return <RegionError title="Your sleep couldn't load" />;

  const { target, days, sessions, year, firstYear } = loaded;
  const latest = sessions.find(({ session_type }) => session_type === "main") ?? sessions.at(0);
  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:pb-10">
        <YearMoon days={days} target={target} />
        {latest ? <LatestSleep session={latest} target={target} /> : <FirstNight target={target} />}
      </div>

      <StatStrip label="Sleep statistics" stats={yearStats(year, days, target)} />

      <Panel aria-labelledby="calendar-title">
        <PanelHeader>
          <PanelTitle id="calendar-title">Sleep calendar</PanelTitle>
          <p className="type-label text-muted-foreground">Against a target of {formatDuration(target)} a day</p>
        </PanelHeader>
        <SleepCalendar days={days} firstYear={firstYear} target={target} />
      </Panel>

      <Suspense fallback={<RegionLoading label="your goals" className="h-80" />}>
        <GoalsAndActivity sessions={sessions} />
      </Suspense>
    </div>
  );
}

/** Loads on its own, so goals never hold up sleep or take it down. */
async function GoalsAndActivity({ sessions }: { sessions: readonly SleepSession[] }) {
  const loaded = await attempt(() => Promise.all([loadGoalList(), listRecentEntries(RECENT)]));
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
