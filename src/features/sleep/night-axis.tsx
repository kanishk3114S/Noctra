import { MINUTES_PER_HOUR } from "@/lib/dates/minutes";
import { cn } from "@/lib/utils";

import { AXIS_LENGTH, AXIS_START, type AxisSpan } from "./night";

const HOURS = Array.from({ length: AXIS_LENGTH / MINUTES_PER_HOUR + 1 }, (_, index) => {
  const hour = (AXIS_START / MINUTES_PER_HOUR + index) % 24;
  return { index, label: `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}` };
});

function labelAlignment(index: number) {
  if (index === 0) return "";
  return index === HOURS.length - 1 ? "-translate-x-full" : "-translate-x-1/2";
}

/** Hour labels for anything drawn from 6 PM to noon. */
export function NightAxisLabels({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("type-data relative h-4.5 text-muted-foreground", className)}>
      {HOURS.filter(({ index }) => index % 3 === 0).map(({ index, label }) => (
        <span
          key={index}
          className={`absolute whitespace-nowrap ${labelAlignment(index)} ${index % 6 === 0 ? "" : "max-sm:hidden"}`}
          style={{ left: `${(index / (HOURS.length - 1)) * 100}%` }}
        >
          {label}
        </span>
      ))}
    </div>
  );
}

type NightAxisProps = {
  span: AxisSpan | null;
  /** Empty is a slot waiting for a night, recorded is an actual one. */
  variant: "empty" | "recorded";
  caption: string;
};

/** One night from 6 PM to noon. Blue is always bedtime, apricot is always waking. */
export function NightAxis({ span, variant, caption }: NightAxisProps) {
  return (
    <div>
      <div className="relative h-20 border-b">
        <div aria-hidden className="absolute inset-0 flex items-end justify-between">
          {HOURS.map(({ index }) => (
            <span key={index} className={`w-px bg-border ${index % 3 === 0 ? "h-full" : "h-2"}`} />
          ))}
        </div>
        {span ? (
          <div
            className={cn(
              "absolute inset-y-4 flex items-center justify-center overflow-hidden px-2",
              variant === "empty" ? "hatched border border-dashed border-input" : "bg-heat-4",
            )}
            style={{ left: `${span.left}%`, width: `${span.width}%` }}
          >
            <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-bedtime" />
            <span className={cn("type-body truncate px-2 font-semibold tabular-nums", variant === "empty" ? "bg-surface" : "text-heat-text-4")}>{caption}</span>
            <span aria-hidden className="absolute inset-y-0 right-0 w-1.5 bg-waking" />
          </div>
        ) : null}
      </div>
      <NightAxisLabels className="mt-2" />
    </div>
  );
}
