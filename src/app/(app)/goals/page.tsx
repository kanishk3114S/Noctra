import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Panel } from "@/components/shared/panel";

export const metadata: Metadata = { title: "Goals" };

const TRACKING_TYPES = [
  { name: "Done or not", example: "Worked out today" },
  { name: "Time spent", example: "Read for 30 minutes" },
  { name: "A count", example: "Solved 5 problems" },
];

export default function GoalsPage() {
  return (
    <>
      <PageHeader title="Goals" description="Habits you track by the day" />
      <Panel>
        <EmptyState title="No goals yet" description="Goal tracking isn't open yet. When it is, you'll be able to measure a goal in one of three ways, each with its own heatmap." />
        <dl className="mt-6 grid gap-x-8 sm:grid-cols-3">
          {TRACKING_TYPES.map(({ name, example }) => (
            <div key={name} className="border-t py-3">
              <dt className="type-body font-medium">{name}</dt>
              <dd className="type-body text-muted-foreground">{example}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </>
  );
}
