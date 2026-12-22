"use client";

import { useState } from "react";

import { Input } from "@/components/ui/input";
import { MINUTES_PER_HOUR } from "@/lib/dates/minutes";

type AmountFieldProps = {
  /** Shared by the fields inside, for labels and for finding a wrong one. */
  id: string;
  name: string;
  type: "duration" | "count";
  initial: number | null;
  unit?: string;
  isInvalid: boolean;
  /** Null while nothing is typed. */
  onChange: (value: number | null) => void;
};

/** Whole minutes from the two typed parts. NaN when either isn't a whole number from zero up, which every form refuses. */
export function durationFrom(hours: string, minutes: string): number {
  const isWhole = (part: string) => /^\d*$/.test(part);
  return isWhole(hours) && isWhole(minutes) ? Number(hours) * MINUTES_PER_HOUR + Number(minutes) : Number.NaN;
}

const SUFFIX = "type-body pointer-events-none absolute inset-y-0 right-3 flex max-w-1/2 items-center truncate text-muted-foreground";

/** Hours and minutes, or a number with its unit. */
export function AmountField({ id, name, type, initial, unit, isInvalid, onChange }: AmountFieldProps) {
  const [first, setFirst] = useState(() => (initial === null ? "" : String(type === "duration" ? Math.floor(initial / MINUTES_PER_HOUR) : initial)));
  const [minutes, setMinutes] = useState(() => (initial === null || type === "count" ? "" : String(initial % MINUTES_PER_HOUR)));
  const shared = { type: "number", min: 0, "aria-invalid": isInvalid || undefined } as const;

  /** Read from the fields themselves: a browser reports text that isn't a number, such as "3-", as empty. */
  function report(event: React.FormEvent<HTMLElement>) {
    const [firstField, minutesField] = event.currentTarget.querySelectorAll("input");
    if (firstField.validity.badInput || minutesField?.validity.badInput) return onChange(Number.NaN);
    if (!firstField.value && !minutesField?.value) return onChange(null);
    onChange(type === "duration" ? durationFrom(firstField.value, minutesField.value) : Number(firstField.value));
  }

  if (type === "count") {
    return (
      <div onInput={report} className="relative">
        <Input id={id} name={name} inputMode="decimal" step="any" value={first} onChange={(event) => setFirst(event.target.value)} {...shared} />
        {unit ? <span className={SUFFIX}>{unit}</span> : null}
      </div>
    );
  }
  return (
    <div onInput={report} className="grid grid-cols-2 gap-2">
      <div className="relative">
        <Input id={id} name={name} aria-label="Hours" inputMode="numeric" max={24} value={first} onChange={(event) => setFirst(event.target.value)} {...shared} />
        <span aria-hidden className={SUFFIX}>
          hours
        </span>
      </div>
      <div className="relative">
        <Input aria-label="Minutes" inputMode="numeric" value={minutes} onChange={(event) => setMinutes(event.target.value)} {...shared} />
        <span aria-hidden className={SUFFIX}>
          minutes
        </span>
      </div>
    </div>
  );
}
