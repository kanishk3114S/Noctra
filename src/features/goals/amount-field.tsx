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

const SUFFIX = "type-body pointer-events-none absolute inset-y-0 right-3 flex max-w-1/2 items-center truncate text-muted-foreground";

/** An amount in a goal's own terms: hours and minutes, or a number with its unit. */
export function AmountField({ id, name, type, initial, unit, isInvalid, onChange }: AmountFieldProps) {
  const [first, setFirst] = useState(() => (initial === null ? "" : String(type === "duration" ? Math.floor(initial / MINUTES_PER_HOUR) : initial)));
  const [minutes, setMinutes] = useState(() => (initial === null || type === "count" ? "" : String(initial % MINUTES_PER_HOUR)));
  const shared = { type: "number", min: 0, "aria-invalid": isInvalid || undefined } as const;

  function change(nextFirst: string, nextMinutes: string) {
    setFirst(nextFirst);
    setMinutes(nextMinutes);
    if (nextFirst === "" && nextMinutes === "") onChange(null);
    else onChange(type === "duration" ? Number(nextFirst) * MINUTES_PER_HOUR + Number(nextMinutes) : Number(nextFirst));
  }

  if (type === "count") {
    return (
      <div className="relative">
        <Input id={id} name={name} inputMode="decimal" step="any" value={first} onChange={(event) => change(event.target.value, "")} {...shared} />
        {unit ? <span className={SUFFIX}>{unit}</span> : null}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-2">
      <div className="relative">
        <Input id={id} name={name} aria-label="Hours" inputMode="numeric" max={24} value={first} onChange={(event) => change(event.target.value, minutes)} {...shared} />
        <span aria-hidden className={SUFFIX}>
          hours
        </span>
      </div>
      <div className="relative">
        <Input aria-label="Minutes" inputMode="numeric" value={minutes} onChange={(event) => change(first, event.target.value)} {...shared} />
        <span aria-hidden className={SUFFIX}>
          minutes
        </span>
      </div>
    </div>
  );
}
