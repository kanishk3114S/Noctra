"use client";

import { useMemo } from "react";

import { Moon } from "@/features/moon/moon";
import { MoonPoster } from "@/features/moon/moon-poster";
import { useLocalToday } from "@/lib/dates/use-local-today";

import { fillYear, type SleepDay } from "./days";

/** The user's own year, one tile per date. */
export function YearMoon({ days, target }: { days: readonly SleepDay[]; target: number }) {
  const today = useLocalToday();
  return (
    <div className="mx-auto aspect-square w-full max-w-md max-lg:mb-14">
      {today ? <Year key={today} today={today} days={days} target={target} /> : null}
    </div>
  );
}

function Year({ today, days, target }: { today: string; days: readonly SleepDay[]; target: number }) {
  const year = Number(today.slice(0, 4));
  const nights = useMemo(() => fillYear(year, days, target), [year, days, target]);
  const levels = useMemo(() => nights.map(({ level }) => level), [nights]);
  const todayIndex = nights.findIndex(({ date }) => date === today);
  const recorded = levels.filter((level) => level > 0).length;
  return (
    <Moon
      nights={nights}
      todayIndex={todayIndex}
      label={`Your sleep in ${year}, one tile per day`}
      hint={`${recorded} of ${nights.length} days recorded.${levels[todayIndex] === 0 ? " Today is the orange tile." : ""}`}
      poster={<MoonPoster levels={levels} todayIndex={todayIndex} />}
      captionClassName="justify-center text-center"
    />
  );
}
