import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Panel, PanelHeader, PanelTitle } from "@/components/shared/panel";
import { RegionError, RegionLoading } from "@/components/shared/region-state";
import { GoalDialog } from "@/features/goals/goal-dialog";
import { GoalIcon } from "@/features/goals/goal-icon";
import { GoalLink } from "@/features/goals/goal-link";
import { GoalList } from "@/features/goals/goal-list";
import { GoalStarters } from "@/features/goals/goal-starters";
import { loadGoalList } from "@/features/goals/load-goal-list";
import { attempt } from "@/lib/attempt";

export const metadata: Metadata = { title: "Goals" };

export default function GoalsPage() {
  return (
    <>
      <PageHeader title="Goals" description="Habits you track by the day">
        <GoalDialog label="New goal" />
      </PageHeader>
      <Suspense fallback={<RegionLoading label="your goals" className="h-80" />}>
        <Goals />
      </Suspense>
    </>
  );
}

async function Goals() {
  const loaded = await attempt(loadGoalList);
  if (!loaded) return <RegionError title="Your goals couldn't load" />;

  const { active, archived, days } = loaded;
  return (
    <div className="stagger flex flex-col gap-8">
      <Panel aria-label="Active goals">{active.length > 0 ? <GoalList goals={active} days={days} /> : <GoalStarters />}</Panel>
      {archived.length > 0 ? (
        <Panel aria-labelledby="archived-title">
          <PanelHeader>
            <PanelTitle id="archived-title">Archived</PanelTitle>
            <p className="type-label text-muted-foreground">Kept with every recorded day</p>
          </PanelHeader>
          <ul>
            {archived.map((goal) => (
              <li key={goal.id} className="flex items-center gap-3 border-t py-3">
                <GoalIcon goal={goal} />
                <GoalLink id={goal.id} className="type-body min-w-0 font-semibold wrap-anywhere underline decoration-input underline-offset-4 hover:decoration-foreground">
                  {goal.name}
                </GoalLink>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
    </div>
  );
}
