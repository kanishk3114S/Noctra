"use client";

import { useState } from "react";

import { Panel, PanelTitle } from "@/components/shared/panel";
import { MINUTES_PER_HOUR } from "@/lib/dates/minutes";
import { cn } from "@/lib/utils";

import { formatDuration } from "../night";
import type { WeekNight } from "./example-week";
import { smoothLine } from "./smooth-line";

function compare(duration: number, target: number) {
  const difference = duration - target;
  if (difference === 0) return "exactly on target";
  return `${formatDuration(Math.abs(difference))} ${difference > 0 ? "over" : "under"} target`;
}

/** Seven nights against the target. Point at, tap or tab through the days. */
export function DurationCard({ nights, target }: { nights: readonly WeekNight[]; target: number }) {
  const [active, setActive] = useState(nights.length - 1);
  const durations = nights.map(({ duration }) => duration);
  const low = Math.min(target, ...durations) - MINUTES_PER_HOUR;
  const high = Math.max(target, ...durations) + MINUTES_PER_HOUR;
  const height = (minutes: number) => 100 - ((minutes - low) / (high - low)) * 100;
  const points = durations.map((duration, index) => ({ x: ((index + 0.5) / nights.length) * 100, y: height(duration) }));
  const line = smoothLine(points);
  const night = nights[active];

  return (
    <Panel className="flex flex-col">
      <PanelTitle>Each night against your target</PanelTitle>
      <p className="type-body mt-1 text-muted-foreground" aria-live="polite">
        <span className="text-foreground">{night.name}</span> {formatDuration(night.duration)}, {compare(night.duration, target)}
      </p>
      <div className="relative mt-6 min-h-52 flex-1">
        <div className="absolute inset-x-0 top-0 bottom-9">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible fill-none">
            <path d={`${line}L${points[points.length - 1].x} 100L${points[0].x} 100Z`} className="fill-heat-1/45" />
            <path d={`M0 ${height(target)}H100`} vectorEffect="non-scaling-stroke" className="stroke-input [stroke-dasharray:3_4]" />
            <path d={line} vectorEffect="non-scaling-stroke" strokeWidth="2" className="stroke-heat-4" />
          </svg>
          <span className="type-data absolute left-0 -translate-y-full pb-0.5 text-muted-foreground" style={{ top: `${height(target)}%` }}>
            {formatDuration(target)}
          </span>
        </div>
        <div className="absolute inset-0 grid grid-cols-7">
          {nights.map(({ day, name, duration }, index) => (
            <button
              key={day}
              type="button"
              aria-pressed={active === index}
              aria-label={`${name}, ${formatDuration(duration)}, ${compare(duration, target)}`}
              onClick={() => setActive(index)}
              onFocus={() => setActive(index)}
              onPointerEnter={(event) => event.pointerType === "mouse" && setActive(index)}
              className="group relative outline-offset-0"
            >
              <span className="absolute inset-x-0 top-0 bottom-9">
                <span className="absolute inset-y-0 left-1/2 w-px bg-foreground opacity-0 transition-opacity group-aria-pressed:opacity-35" />
                <span
                  className="absolute left-1/2 size-2.5 -translate-1/2 rounded-full bg-heat-4 transition-[scale] group-aria-pressed:scale-150 group-aria-pressed:bg-heat-5"
                  style={{ top: `${points[index].y}%` }}
                />
              </span>
              <span className={cn("type-label absolute inset-x-0 bottom-1 text-muted-foreground group-aria-pressed:text-foreground")}>{day}</span>
            </button>
          ))}
        </div>
      </div>
    </Panel>
  );
}
