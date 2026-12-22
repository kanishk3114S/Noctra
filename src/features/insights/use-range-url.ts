"use client";

import { usePathname, useSearchParams } from "next/navigation";

import type { Period } from "@/lib/dates/calendar-period";

import { periodProblem, presetPeriod, type RangeId, RANGES } from "./range";

const DEFAULT = "30";

/** Keeps the range in the address, so a reload or a bookmark opens the same dates. */
export function useRangeUrl(today: string) {
  const pathname = usePathname();
  const params = useSearchParams();
  const asked = RANGES.find(({ id }) => id === params.get("range"))?.id ?? DEFAULT;
  const custom = { start: params.get("from") ?? "", end: params.get("to") ?? "" };
  // A custom range typed wrongly into the address falls back to the usual one.
  const id = asked === "custom" && periodProblem(custom, today) ? DEFAULT : asked;
  const period = id === "custom" ? custom : presetPeriod(id, today);

  /** Changes the address without asking the server for the page again. */
  function choose(next: RangeId, dates: Period = period) {
    const query = new URLSearchParams();
    if (next !== DEFAULT) query.set("range", next);
    if (next === "custom") {
      query.set("from", dates.start);
      query.set("to", dates.end);
    }
    window.history.replaceState(null, "", query.size > 0 ? `${pathname}?${query}` : pathname);
  }

  return { id, period, choose };
}
