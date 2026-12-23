"use client";

import { useMemo } from "react";

import { YearMoon } from "@/features/moon/year-moon";

import type { SleepDay } from "./days";

/** Someone's year of sleep. */
export function SleepMoon({ days, target, subject = "Your sleep" }: { days: readonly SleepDay[]; target: number; subject?: string }) {
  const values = useMemo(() => new Map(days.map(({ date, minutes }) => [date, minutes])), [days]);
  return <YearMoon values={values} target={target} subject={subject} />;
}
