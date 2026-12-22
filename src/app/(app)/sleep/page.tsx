import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Panel } from "@/components/shared/panel";
import { FirstNight } from "@/features/sleep/first-night";

export const metadata: Metadata = { title: "Sleep" };

export default function SleepPage() {
  return (
    <>
      <PageHeader title="Sleep" description="Every night and nap you record" />
      <div className="flex flex-col gap-4">
        <FirstNight />
        <Panel>
          <EmptyState title="History" description="Recorded nights are listed here, newest first. Each one counts toward the day you woke up." />
        </Panel>
      </div>
    </>
  );
}
