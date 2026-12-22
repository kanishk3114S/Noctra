import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Panel } from "@/components/shared/panel";
import { RegionError, RegionLoading } from "@/components/shared/region-state";
import { listGoals } from "@/features/goals/goals";
import { Downloads } from "@/features/insights/downloads";
import { InsightsView } from "@/features/insights/insights-view";
import { loadInsights } from "@/features/insights/load-insights";
import { getOrCreateProfile } from "@/features/profile/profile";
import { listSessions } from "@/features/sleep/sessions";
import { SleepDialog } from "@/features/sleep/sleep-dialog";
import { WeekStudio } from "@/features/sleep/week-studio/week-studio";
import { requireUser } from "@/lib/auth/session";
import { attempt } from "@/lib/attempt";
import { addDays } from "@/lib/dates/local-date";

export const metadata: Metadata = { title: "Insights" };

export default function InsightsPage() {
  return (
    <>
      <PageHeader title="Insights" description="What your nights add up to" />
      <Suspense fallback={<RegionLoading label="your insights" className="h-[60rem]" />}>
        <Insights />
      </Suspense>
    </>
  );
}

async function load() {
  "use cache: private";
  cacheLife("personal");
  await requireUser();
  // Yesterday in UTC is never later than the user's own date, so this always
  // covers their last year and every preset range.
  const year = Number(addDays(new Date().toISOString().slice(0, 10), -1).slice(0, 4));
  const loadedFrom = `${year - 1}-01-01`;
  const [data, goals, profile, { sessions }] = await Promise.all([loadInsights(loadedFrom), listGoals(), getOrCreateProfile(), listSessions({ limit: 1 })]);
  return { data, loadedFrom, goals, profile, hasSleep: sessions.length > 0 };
}

async function Insights() {
  const loaded = await attempt(load);
  if (!loaded) return <RegionError title="Your insights couldn't load" />;

  const { data, loadedFrom, goals, profile, hasSleep } = loaded;
  const target = profile.sleep_target_minutes;
  if (!hasSleep && data.goalDays.length === 0) {
    return (
      <div className="stagger flex flex-col gap-8">
        <Panel>
          <EmptyState title="Your charts start with one night" description="Log your sleep and this page fills with your own averages, bedtimes and streaks. Until then, play with the example week below.">
            <SleepDialog label="Log sleep" timezone={profile.timezone} />
          </EmptyState>
        </Panel>
        <WeekStudio target={target} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-8">
      <InsightsView data={data} loadedFrom={loadedFrom} goals={goals} target={target} />
      <Downloads />
    </div>
  );
}
