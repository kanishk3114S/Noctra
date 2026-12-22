import type { HeatLevel } from "./heat-level";

/** Untracked cells are hollow, so a missing day never looks like a low one. */
export const HEAT_CELL: Record<HeatLevel, string> = {
  0: "border border-border bg-heat-0/40",
  1: "bg-heat-1",
  2: "bg-heat-2",
  3: "bg-heat-3",
  4: "bg-heat-4",
  5: "bg-heat-5",
};

/** Text that stays readable on each of them. */
export const HEAT_TEXT: Record<HeatLevel, string> = {
  0: "text-muted-foreground",
  1: "text-foreground",
  2: "text-foreground",
  3: "text-background",
  4: "text-background",
  5: "text-background",
};
