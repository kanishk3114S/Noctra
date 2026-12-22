"use client";

import { useState } from "react";

import { LogoMark } from "@/components/layout/logo";
import { Panel, PanelHeader, PanelTitle } from "@/components/shared/panel";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { DEFAULT_SLEEP_TARGET_MINUTES, formatDuration } from "../night";
import { NightAxisLabels } from "../night-axis";
import { FormulaCard, type Measure } from "../formula-card";
import { formatAxisClock, type NightsSummary, summarizeNights } from "../week";
import { DurationCard } from "./duration-card";
import { EXAMPLE_WEEK, type WeekNight } from "./example-week";
import { NightRow } from "./night-row";
import { WeekReport } from "./week-report";

function buildMeasures(summary: NightsSummary, target: number): Measure[] {
  const { recorded, totalMinutes, averageMinutes, onTarget, targetShare, averageBedtime, bedtimeSpread } = summary;
  return [
    { name: "Average", value: formatDuration(averageMinutes), working: `${formatDuration(totalMinutes)} of sleep, shared across ${recorded} recorded nights.` },
    { name: "Target met", value: `${targetShare}%`, working: `${onTarget} of ${recorded} recorded nights reached ${formatDuration(target)}.` },
    { name: "Bedtime", value: formatAxisClock(averageBedtime), working: `The middle point of ${recorded} bedtimes, counted straight through midnight.` },
    { name: "Drift", value: formatDuration(bedtimeSpread), working: "How far a bedtime usually lands from your average one. Smaller is steadier." },
  ];
}

/**
 * A week you can drag. Seven nights run through the target into a report, and
 * every number is worked out from the bars on screen. It starts as an example,
 * says so, and saves nothing.
 */
export function WeekStudio({ target = DEFAULT_SLEEP_TARGET_MINUTES }: { target?: number }) {
  const [nights, setNights] = useState<WeekNight[]>(EXAMPLE_WEEK);
  const [active, setActive] = useState<number | null>(null);
  const [print, setPrint] = useState(0);
  const summary = summarizeNights(nights, target);
  if (!summary) return null;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <Panel className="lg:col-span-2">
        <PanelHeader>
          <div>
            <PanelTitle>Seven nights, one report</PanelTitle>
            <p className="type-body mt-1 text-pretty text-muted-foreground">
              An example week. Drag the <span className="text-bedtime">blue</span> end to change bedtime, the <span className="text-waking">orange</span> end to
              change waking. Nothing is saved.
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={() => {
              setNights(EXAMPLE_WEEK);
              setPrint(print + 1);
            }}
          >
            Reset the week
          </Button>
        </PanelHeader>

        <div className="grid items-center gap-y-6 lg:grid-cols-[minmax(0,1fr)_5rem_5.5rem_3rem_14.5rem]">
          <div>
            <ul>
              {nights.map((night, index) => (
                <NightRow
                  key={night.day}
                  night={night}
                  target={target}
                  active={active === index}
                  onActive={(isActive) => setActive(isActive ? index : null)}
                  onChange={(next) => setNights(nights.map((other, position) => (position === index ? next : other)))}
                  onCommit={() => setPrint((count) => count + 1)}
                />
              ))}
            </ul>
            <NightAxisLabels className="mt-1 mr-17 ml-11 sm:mr-18 sm:ml-12" />
          </div>

          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="mb-5.5 hidden h-77 w-full fill-none lg:block">
            {nights.map(({ day }, index) => {
              const y = ((index + 0.5) / nights.length) * 100;
              return (
                <path
                  key={day}
                  d={`M4 ${y}C55 ${y} 45 50 100 50`}
                  vectorEffect="non-scaling-stroke"
                  className={cn(active === index ? "animate-flow stroke-primary [stroke-dasharray:3_4]" : "stroke-input/50")}
                />
              );
            })}
          </svg>
          <div className="hidden justify-items-center gap-1.5 border border-input bg-surface-raised py-4 text-center lg:mb-5.5 lg:grid">
            <LogoMark className="size-6" />
            <span className="type-data">{formatDuration(target)}</span>
            <span className="type-data text-muted-foreground">target</span>
          </div>
          <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden className="mb-5.5 hidden h-4 w-full fill-none lg:block">
            <path d="M0 5H96" vectorEffect="non-scaling-stroke" className={active === null ? "stroke-input/50" : "animate-flow stroke-primary [stroke-dasharray:3_4]"} />
          </svg>
          <WeekReport nights={nights} summary={summary} target={target} print={print} activeDay={active === null ? null : nights[active].day} />
        </div>
      </Panel>
      <FormulaCard measures={buildMeasures(summary, target)} />
      <DurationCard nights={nights} target={target} />
    </div>
  );
}
