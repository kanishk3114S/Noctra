import type { Metadata } from "next";

import { HeatScale } from "@/components/heatmap/heat-scale";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Panel, PanelHeader, PanelTitle } from "@/components/shared/panel";
import { type Stat, StatStrip } from "@/components/shared/stat-strip";
import { TodayLabel } from "@/components/shared/today-label";
import { FirstNight } from "@/features/sleep/first-night";
import { DEFAULT_SLEEP_TARGET_MINUTES, formatDuration } from "@/features/sleep/night";
import { SleepYear } from "@/features/sleep/sleep-year";

export const metadata: Metadata = { title: "Overview" };

const EMPTY_SLEEP_STATS: Stat[] = [
  { label: "Average sleep", value: null, basis: "Per recorded day" },
  { label: "Target met", value: null, basis: "Of recorded days" },
  { label: "Total sleep", value: null, basis: "All recorded hours" },
  { label: "Best streak", value: null, basis: "Days in a row on target" },
];

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Overview" description={<TodayLabel />}>
        <p className="type-body text-muted-foreground">
          Sleep target <span className="font-mono text-foreground">{formatDuration(DEFAULT_SLEEP_TARGET_MINUTES)}</span>
        </p>
      </PageHeader>

      <div className="flex flex-col gap-4">
        <FirstNight />
        <StatStrip label="Sleep statistics" stats={EMPTY_SLEEP_STATS} />

        <Panel aria-labelledby="year-title">
          <PanelHeader>
            <PanelTitle id="year-title">Your year in sleep</PanelTitle>
            <p className="type-label text-muted-foreground">No nights recorded</p>
          </PanelHeader>
          <div className="grid grid-cols-1 gap-6 wide:grid-cols-[minmax(0,1fr)_auto]">
            <SleepYear />
            <HeatScale title="Share of target" />
          </div>
        </Panel>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Panel>
            <EmptyState title="Goals" description="Reading, training, practice. Each goal you add gets a year of its own, next to your sleep. No goals yet." />
          </Panel>
          <Panel>
            <EmptyState title="Recent activity" description="Nights and goal progress show up here as you record them." />
          </Panel>
        </div>
      </div>
    </>
  );
}
