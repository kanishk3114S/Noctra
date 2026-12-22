import { AXIS_LENGTH, AXIS_START, type AxisSpan, MINUTES_PER_HOUR } from "./night";

const HOURS = Array.from({ length: AXIS_LENGTH / MINUTES_PER_HOUR + 1 }, (_, index) => {
  const hour = (AXIS_START / MINUTES_PER_HOUR + index) % 24;
  return { index, label: `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}` };
});

function labelAlignment(index: number) {
  if (index === 0) return "";
  return index === HOURS.length - 1 ? "-translate-x-full" : "-translate-x-1/2";
}

type NightAxisProps = {
  span: AxisSpan | null;
  /** Empty is a slot waiting for a night, recorded is an actual one. */
  variant: "empty" | "recorded";
  caption: string;
};

/**
 * One night from 6 PM to noon. NOCTRA's signature: blue is always bedtime,
 * amber is always waking.
 */
export function NightAxis({ span, variant, caption }: NightAxisProps) {
  return (
    <div>
      <div className="relative h-20">
        <div aria-hidden className="absolute inset-0 flex items-end justify-between">
          {HOURS.map(({ index }) => (
            <span key={index} className={`w-px bg-border ${index % 3 === 0 ? "h-full" : "h-2"}`} />
          ))}
        </div>
        {span ? (
          <div
            className={
              variant === "empty"
                ? "absolute inset-y-4 flex items-center justify-center rounded-sm border border-dashed border-input bg-surface px-2"
                : "absolute inset-y-4 flex items-center justify-center overflow-hidden rounded-sm bg-surface-raised px-2"
            }
            style={{ left: `${span.left}%`, width: `${span.width}%` }}
          >
            <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-bedtime" />
            <span className="type-data truncate text-foreground">{caption}</span>
            <span aria-hidden className="absolute inset-y-0 right-0 w-1 bg-waking" />
          </div>
        ) : null}
      </div>
      <div aria-hidden className="type-data relative mt-2 h-4 text-muted-foreground">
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
    </div>
  );
}
