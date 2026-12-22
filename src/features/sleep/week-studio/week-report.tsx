import { MINUTES_PER_HOUR } from "@/lib/dates/minutes";
import { cn } from "@/lib/utils";

import { formatDuration } from "../night";
import { formatAxisClock, type NightsSummary } from "../week";
import type { WeekNight } from "./example-week";

const CHART_TOP = 12 * MINUTES_PER_HOUR;

type WeekReportProps = {
  nights: readonly WeekNight[];
  summary: NightsSummary;
  target: number;
  /** Goes up with every finished change, so a new sheet slides onto the stack. */
  print: number;
  activeDay: string | null;
};

export function WeekReport({ nights, summary, target, print, activeDay }: WeekReportProps) {
  const facts = [
    { name: "On target", value: `${summary.onTarget} of ${summary.recorded}` },
    { name: "Usual bedtime", value: formatAxisClock(summary.averageBedtime) },
    { name: "Usual waking", value: formatAxisClock(summary.averageWaking) },
  ];

  return (
    <div className="relative mt-5 mr-4">
      <span aria-hidden className="absolute inset-0 translate-x-4 -translate-y-4 border bg-surface opacity-50" />
      <span aria-hidden className="absolute inset-0 translate-x-2 -translate-y-2 border bg-surface" />
      <div key={print} className={cn("relative border border-input bg-surface-raised p-4", print > 0 && "animate-sheet-in")}>
        <p className="type-label text-muted-foreground">Average night</p>
        <p className="type-metric mt-1">{formatDuration(summary.averageMinutes)}</p>

        <div aria-hidden className="relative mt-4 flex h-20 items-end gap-1.5">
          <span className="absolute inset-x-0 border-t border-dashed border-input" style={{ bottom: `${(target / CHART_TOP) * 100}%` }} />
          {nights.map(({ day, duration }) => (
            <span
              key={day}
              className={cn("flex-1 transition-colors", activeDay === day ? "bg-primary" : duration >= target ? "bg-heat-3" : "bg-heat-1")}
              style={{ height: `${Math.min(100, (duration / CHART_TOP) * 100)}%` }}
            />
          ))}
        </div>

        <dl className="mt-4">
          {facts.map(({ name, value }) => (
            <div key={name} className="type-data flex justify-between gap-3 border-t py-2 last:pb-0">
              <dt className="text-muted-foreground">{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
