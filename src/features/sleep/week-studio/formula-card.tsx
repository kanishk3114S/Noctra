"use client";

import { useState } from "react";

import { LogoMark } from "@/components/layout/logo";
import { Panel, PanelTitle } from "@/components/shared/panel";

import { formatDuration } from "../night";
import { formatAxisClock, type NightsSummary } from "../week";

/** Drawn in a 100 by 100 box between the two columns of buttons and the hub. */
const LINES = ["M0 25H40V50H50", "M0 75H40V50H50", "M100 25H60V50H50", "M100 75H60V50H50"];

function buildMeasures(summary: NightsSummary, target: number) {
  const { recorded, totalMinutes, averageMinutes, onTarget, targetShare, averageBedtime, bedtimeSpread } = summary;
  return [
    { name: "Average", value: formatDuration(averageMinutes), working: `${formatDuration(totalMinutes)} of sleep, shared across ${recorded} recorded nights.` },
    { name: "Target met", value: `${targetShare}%`, working: `${onTarget} of ${recorded} recorded nights reached ${formatDuration(target)}.` },
    { name: "Bedtime", value: formatAxisClock(averageBedtime), working: `The middle point of ${recorded} bedtimes, counted straight through midnight.` },
    { name: "Drift", value: formatDuration(bedtimeSpread), working: "How far a bedtime usually lands from your average one. Smaller is steadier." },
  ];
}

/** Shows how each number is worked out, one at a time. */
export function FormulaCard({ summary, target }: { summary: NightsSummary; target: number }) {
  const [active, setActive] = useState(0);
  const measures = buildMeasures(summary, target);
  const { value, working } = measures[active];

  const button = (index: number) => (
    <button
      key={index}
      type="button"
      aria-pressed={active === index}
      onClick={() => setActive(index)}
      onPointerEnter={(event) => event.pointerType === "mouse" && setActive(index)}
      className="type-label h-11 border bg-surface-raised px-1 transition-[border-color,translate] hover:-translate-y-0.5 aria-pressed:border-primary"
    >
      {measures[index].name}
    </button>
  );

  return (
    <Panel className="flex flex-col">
      <PanelTitle>No mystery score</PanelTitle>
      <p className="type-body mt-1 text-muted-foreground">Every number can show its working.</p>
      <div className="my-6 grid h-32 grid-cols-[minmax(0,6rem)_minmax(0,1fr)_minmax(0,6rem)]">
        <div className="grid content-around">{[0, 1].map(button)}</div>
        <div className="relative grid place-items-center">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full fill-none">
            {LINES.map((line, index) => (
              <path key={line} d={line} vectorEffect="non-scaling-stroke" className={active === index ? "animate-flow stroke-primary [stroke-dasharray:3_4]" : "stroke-input/50"} />
            ))}
          </svg>
          <span className="relative grid size-12 place-items-center border border-input bg-surface-raised">
            <LogoMark className="size-6" />
          </span>
        </div>
        <div className="grid content-around">{[2, 3].map(button)}</div>
      </div>
      <div aria-live="polite" className="mt-auto min-h-24">
        <p className="type-metric">{value}</p>
        <p className="type-body mt-1 text-pretty text-muted-foreground">{working}</p>
      </div>
    </Panel>
  );
}
