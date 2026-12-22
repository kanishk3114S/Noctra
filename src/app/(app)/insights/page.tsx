import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Panel } from "@/components/shared/panel";

export const metadata: Metadata = { title: "Insights" };

export default function InsightsPage() {
  return (
    <>
      <PageHeader title="Insights" description="Patterns across weeks and months" />
      <Panel>
        <EmptyState title="Nothing to compare yet" description="Insights are worked out only from nights you record: how long you sleep, how steady your bedtime is, and how often you reach your target." />
      </Panel>
    </>
  );
}
