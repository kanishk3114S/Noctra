import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Panel } from "@/components/shared/panel";
import { GoalSampler } from "@/features/goals/goal-sampler";

export const metadata: Metadata = { title: "Goals" };

export default function GoalsPage() {
  return (
    <>
      <PageHeader title="Goals" description="Habits you track by the day" />
      <Panel>
        <EmptyState
          title="No goals yet"
          description="Goal tracking isn't open yet. These examples show the three ways you'll measure one, and how each day will look. Try them: nothing is saved."
        />
        <div className="mt-6">
          <GoalSampler />
        </div>
      </Panel>
    </>
  );
}
