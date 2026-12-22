"use client";

import { useRef } from "react";

import { HEAT_CELL } from "@/components/heatmap/heat-cell";
import { heatLevel } from "@/components/heatmap/heat-level";
import { MINUTES_PER_HOUR } from "@/lib/dates/minutes";
import { cn } from "@/lib/utils";

import { AXIS_LENGTH, formatDuration } from "../night";
import { DRAG_STEP, formatAxisClock, moveEdge, type NightEdge } from "../week";
import type { WeekNight } from "./example-week";

const EDGES: { edge: NightEdge; label: string; color: string; position: string }[] = [
  { edge: "bedtime", label: "fell asleep", color: "bg-bedtime", position: "left-0 -translate-x-1/2" },
  { edge: "waking", label: "woke up", color: "bg-waking", position: "right-0 translate-x-1/2" },
];

type NightRowProps = {
  night: WeekNight;
  target: number;
  active: boolean;
  onActive: (active: boolean) => void;
  onChange: (night: WeekNight) => void;
  /** The end of a drag, or a key press. */
  onCommit: () => void;
};

export function NightRow({ night, target, active, onActive, onChange, onCommit }: NightRowProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const move = (edge: NightEdge, offset: number) => onChange({ ...night, ...moveEdge(night, edge, offset) });

  function onKeyDown(event: React.KeyboardEvent, edge: NightEdge) {
    const step = { ArrowRight: DRAG_STEP, ArrowUp: DRAG_STEP, ArrowLeft: -DRAG_STEP, ArrowDown: -DRAG_STEP, PageUp: MINUTES_PER_HOUR, PageDown: -MINUTES_PER_HOUR }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    move(edge, (edge === "bedtime" ? night.start : night.start + night.duration) + step);
    onCommit();
  }

  return (
    <li
      className="grid h-11 grid-cols-[2.25rem_minmax(0,1fr)_3.75rem] items-center gap-2 sm:gap-3"
      onPointerEnter={() => onActive(true)}
      onPointerLeave={() => onActive(false)}
      onFocus={() => onActive(true)}
      onBlur={() => onActive(false)}
    >
      <span className={cn("type-label transition-colors", active ? "text-foreground" : "text-muted-foreground")}>{night.day}</span>
      <div ref={trackRef} className="hatched relative h-7 border">
        <div
          className={cn("absolute inset-y-0", HEAT_CELL[heatLevel(night.duration, target)])}
          style={{ left: `${(night.start / AXIS_LENGTH) * 100}%`, width: `${(night.duration / AXIS_LENGTH) * 100}%` }}
        >
          {EDGES.map(({ edge, label, color, position }) => {
            const offset = edge === "bedtime" ? night.start : night.start + night.duration;
            return (
              <div
                key={edge}
                role="slider"
                tabIndex={0}
                aria-label={`${night.name}, ${label}`}
                aria-valuemin={0}
                aria-valuemax={AXIS_LENGTH}
                aria-valuenow={offset}
                aria-valuetext={formatAxisClock(offset)}
                onKeyDown={(event) => onKeyDown(event, edge)}
                onPointerDown={(event) => {
                  draggingRef.current = true;
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  const box = trackRef.current?.getBoundingClientRect();
                  if (draggingRef.current && box) move(edge, ((event.clientX - box.left) / box.width) * AXIS_LENGTH);
                }}
                onLostPointerCapture={() => {
                  draggingRef.current = false;
                  onCommit();
                }}
                className={cn("absolute -inset-y-2 grid w-6 cursor-ew-resize touch-none place-items-center rounded-md sm:w-7", position)}
              >
                <span aria-hidden className={cn("h-9 w-1.5 rounded-sm", color)} />
              </div>
            );
          })}
        </div>
      </div>
      <span className="type-data text-right text-foreground">{formatDuration(night.duration)}</span>
    </li>
  );
}
