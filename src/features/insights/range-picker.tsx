"use client";

import { useId, useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Period } from "@/lib/dates/calendar-period";
import { formatIsoDate } from "@/lib/dates/local-date";

import { periodProblem, type RangeId, RANGES } from "./range";

type RangePickerProps = {
  id: RangeId;
  period: Period;
  today: string;
  onChoose: (id: RangeId, period?: Period) => void;
};

const formatDate = (date: string) => formatIsoDate(date, { month: "short", day: "numeric", year: "numeric" });

/** One range for everything on the page, PRD 9.2. */
export function RangePicker({ id, period, today, onChoose }: RangePickerProps) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div role="group" aria-label="Dates to show" className="grid w-full grid-cols-3 rounded-md border border-input sm:flex sm:w-auto">
          {RANGES.map((range) => (
            <button
              key={range.id}
              type="button"
              aria-pressed={id === range.id}
              onClick={() => onChoose(range.id)}
              className="type-body h-9.5 rounded-[3px] px-3 font-semibold text-muted-foreground transition-colors hover:text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground pointer-coarse:h-11"
            >
              {range.label}
            </button>
          ))}
        </div>
        <p aria-live="polite" className="type-body text-muted-foreground tabular-nums">
          {formatDate(period.start)} to {formatDate(period.end)}
        </p>
      </div>
      {id === "custom" ? <CustomDates initial={period} today={today} onChoose={(dates) => onChoose("custom", dates)} /> : null}
    </div>
  );
}

/** Applies as soon as both dates work, and says what is wrong until then. */
function CustomDates({ initial, today, onChoose }: { initial: Period; today: string; onChoose: (period: Period) => void }) {
  const id = useId();
  const [dates, setDates] = useState(initial);
  const problem = periodProblem(dates, today);

  function change(next: Partial<Period>) {
    const changed = { ...dates, ...next };
    setDates(changed);
    if (!periodProblem(changed, today)) onChoose(changed);
  }

  const field = (edge: keyof Period, label: string) => (
    <div>
      <Label htmlFor={`${id}-${edge}`}>{label}</Label>
      <Input
        id={`${id}-${edge}`}
        type="date"
        max={today}
        value={dates[edge]}
        aria-invalid={problem ? true : undefined}
        aria-describedby={`${id}-problem`}
        onChange={(event) => change({ [edge]: event.target.value })}
      />
    </div>
  );

  return (
    <div className="mt-4 max-w-md">
      <div className="grid grid-cols-1 gap-3 min-[22rem]:grid-cols-2">
        {field("start", "First day")}
        {field("end", "Last day")}
      </div>
      <p id={`${id}-problem`} role="alert" className="type-label mt-1.5 text-destructive empty:hidden">
        {problem}
      </p>
    </div>
  );
}
