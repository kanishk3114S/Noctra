import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { Panel, PanelHeader, PanelTitle } from "@/components/shared/panel";
import { RegionError, RegionLoading } from "@/components/shared/region-state";
import { buttonVariants } from "@/components/ui/button";
import type { GoalEntry } from "@/db/types";
import { describeTarget, formatAmount } from "@/features/goals/goal";
import { GoalActions } from "@/features/goals/goal-actions";
import { GoalIcon } from "@/features/goals/goal-icon";
import { GoalMoon } from "@/features/goals/goal-moon";
import { GoalOverview } from "@/features/goals/goal-overview";
import { GoalToday } from "@/features/goals/goal-today";
import { getGoal, listGoalDays, listRecentEntries } from "@/features/goals/goals";
import { attempt } from "@/lib/attempt";
import { requireUser } from "@/lib/auth/session";
import { formatIsoDate } from "@/lib/dates/local-date";
import { isRowId } from "@/lib/http/respond";

export const metadata: Metadata = { title: "Goal" };

const RECENT = 6;

type Props = PageProps<"/goals/[goalId]">;

export default function GoalPage({ params }: Props) {
  return (
    <Suspense fallback={<RegionLoading label="this goal" className="h-[36rem]" />}>
      <GoalDetail params={params} />
    </Suspense>
  );
}

async function loadGoal(id: string) {
  "use cache: private";
  cacheLife("personal");
  await requireUser();
  if (!isRowId(id)) return { goal: null };
  const [goal, days, recent] = await Promise.all([getGoal(id), listGoalDays({ goalId: id }), listRecentEntries(RECENT, id)]);
  return goal ? { goal, days, recent } : { goal: null };
}

async function GoalDetail({ params }: Pick<Props, "params">) {
  const { goalId } = await params;
  const loaded = await attempt(() => loadGoal(goalId));
  if (!loaded) return <RegionError title="This goal couldn't load" />;
  if (!loaded.goal) {
    return (
      <EmptyState headingLevel="h1" title="This goal isn't here" description="It may have been deleted, or the address is wrong.">
        <Link href="/goals" className={buttonVariants()}>
          See your goals
        </Link>
      </EmptyState>
    );
  }

  const { goal, days, recent } = loaded;
  return (
    <div className="stagger flex flex-col gap-8">
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="flex max-w-2xl min-w-0 items-start gap-4">
          <GoalIcon goal={goal} />
          <div className="min-w-0">
            <h1 className="type-title wrap-anywhere">{goal.name}</h1>
            <p className="type-body mt-1 text-muted-foreground">
              {describeTarget(goal)}
              {goal.archived_at ? ". Archived" : null}
            </p>
            {goal.description ? <p className="type-body mt-3 text-pretty wrap-anywhere whitespace-pre-line">{goal.description}</p> : null}
          </div>
        </div>
        <GoalActions goal={goal} recordedDays={days.length} />
      </header>
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:pb-10">
        <GoalMoon goal={goal} days={days} />
        <GoalToday goal={goal} days={days} />
      </div>
      <GoalOverview goal={goal} days={days} />
      <Panel aria-labelledby="recent-title">
        <PanelHeader>
          <PanelTitle id="recent-title">Recent activity</PanelTitle>
        </PanelHeader>
        {recent.length > 0 ? (
          <ul>
            {recent.map((entry) => (
              <RecentDay key={entry.id} entry={entry} amount={formatAmount(goal, entry.value)} />
            ))}
          </ul>
        ) : (
          <p className="type-body text-muted-foreground">Days you record show up here, with their notes.</p>
        )}
      </Panel>
    </div>
  );
}

function RecentDay({ entry, amount }: { entry: GoalEntry; amount: string }) {
  return (
    <li className="type-body border-t py-2.5">
      <p className="flex justify-between gap-4">
        <span className="text-muted-foreground">{formatIsoDate(entry.entry_date, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</span>
        <span className="tabular-nums">{amount}</span>
      </p>
      {entry.note ? <p className="mt-1 text-pretty wrap-anywhere whitespace-pre-line">{entry.note}</p> : null}
    </li>
  );
}
