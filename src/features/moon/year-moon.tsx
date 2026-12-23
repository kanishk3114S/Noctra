"use client";

import { useMemo, ViewTransition } from "react";

import { useLocalToday } from "@/lib/dates/use-local-today";

import { fillYear } from "./fill-year";
import { Moon } from "./moon";
import { MoonPoster } from "./moon-poster";

type YearMoonProps = {
  /** Recorded days only, by date. */
  values: ReadonlyMap<string, number>;
  target: number;
  /** What the moon holds, such as "Your sleep". */
  subject: string;
  /** Keep it outside the component. Sleep doesn't need one. */
  format?: (value: number) => string;
};

/** This year of anything measured by the day, one tile per date. Moving between moons fades one into the next. */
export function YearMoon(props: YearMoonProps) {
  const today = useLocalToday();
  return (
    <ViewTransition name="year-moon" share="moon" default="none">
      <div className="mx-auto aspect-square w-full max-w-md max-lg:mb-6">{today ? <Year key={today} today={today} {...props} /> : null}</div>
    </ViewTransition>
  );
}

function Year({ today, values, target, subject, format }: YearMoonProps & { today: string }) {
  const year = Number(today.slice(0, 4));
  const nights = useMemo(() => fillYear(year, values, target), [year, values, target]);
  const levels = useMemo(() => nights.map(({ level }) => level), [nights]);
  const todayIndex = nights.findIndex(({ date }) => date === today);
  const recorded = levels.filter((level) => level > 0).length;
  return (
    <Moon
      nights={nights}
      todayIndex={todayIndex}
      label={`${subject} in ${year}, one tile per day`}
      hint={`${recorded} of ${nights.length} days recorded.${levels[todayIndex] === 0 ? " Today is the orange tile." : ""}`}
      format={format}
      poster={<MoonPoster levels={levels} todayIndex={todayIndex} />}
      captionClassName="justify-center text-center"
    />
  );
}
