"use client";

import { Moon } from "@/features/moon/moon";

import { buildExampleYear, EXAMPLE_YEAR } from "./example-year";

const NIGHTS = buildExampleYear(EXAMPLE_YEAR);

export function ExampleMoon({ poster }: { poster: React.ReactNode }) {
  return (
    <Moon
      nights={NIGHTS}
      label="Example year of sleep, one tile per night"
      hint="An example year. Point at a night, or drag to turn it."
      spin
      poster={poster}
      className="contents"
      globeClassName="absolute top-[21rem] left-1/2 w-[min(118vw,34rem)] -translate-x-1/2 sm:top-[19rem] sm:w-[44rem] lg:top-32 lg:left-[69%] lg:w-[min(66vw,60rem)]"
      captionClassName="absolute bottom-0 left-0 z-1 w-full bg-background px-4 py-3 sm:px-8 lg:bottom-10 lg:left-[max(2rem,calc(50%-38rem))] lg:w-auto lg:bg-transparent lg:p-0"
    />
  );
}
