import type { Goal, GoalEntry } from "@/db/types";
import { formatDuration } from "@/features/sleep/night";
import { MINUTES_PER_DAY } from "@/lib/dates/minutes";

export type TrackingType = Goal["tracking_type"];

/** Palettes in globals.css, one hue each from dark to light. */
export const GOAL_COLORS = ["moss", "lichen", "sea", "iris", "heather", "rose"] as const;
export type GoalColor = (typeof GOAL_COLORS)[number];

/** Drawn by goal-icon.tsx. */
export const GOAL_ICONS = ["target", "book", "study", "code", "write", "language", "music", "art", "workout", "run", "bike", "mind", "nature", "water", "food", "coffee"] as const;
export type GoalIconName = (typeof GOAL_ICONS)[number];

export const NAME_MAX = 80;
export const DESCRIPTION_MAX = 500;
export const UNIT_MAX = 20;
export const COUNT_MAX = 1_000_000;
/** A safeguard against runaway use, PRD 8. Archived goals count too. */
export const MAX_GOALS = 100;

/** A stored name the app no longer knows still shows as something. */
export const toGoalColor = (color: string): GoalColor => GOAL_COLORS.find((name) => name === color) ?? "moss";
export const toGoalIcon = (icon: string): GoalIconName => GOAL_ICONS.find((name) => name === icon) ?? "target";

/** What fills a day. A done-or-not goal stores 1 or 0, so its target is 1. */
export const targetOf = ({ tracking_type, target_value }: Pick<Goal, "tracking_type" | "target_value">) => (tracking_type === "boolean" ? 1 : (target_value ?? 1));

type Measure = Pick<Goal, "tracking_type" | "unit">;

/** One problem, page or glass. Units are typed in the plural, and anything unusual is left as it was written. */
const toSingular = (unit: string) => (/(ss|x|ch|sh)es$/.test(unit) ? unit.slice(0, -2) : unit.replace(/([^s])s$/, "$1"));

/** "Done", "1h 20m" or "4 problems". */
export function formatAmount({ tracking_type, unit }: Measure, value: number): string {
  if (tracking_type === "boolean") return value >= 1 ? "Done" : "Not done";
  if (tracking_type === "duration") return formatDuration(value);
  const count = value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return unit ? `${count} ${value === 1 ? toSingular(unit) : unit}` : count;
}

export function describeTarget(goal: Pick<Goal, "tracking_type" | "unit" | "target_value">): string {
  return goal.tracking_type === "boolean" ? "Done or not, each day" : `${formatAmount(goal, targetOf(goal))} a day`;
}

/** Whole percent of the target. Never rounds up to 100 before the target is met. */
export function percentOf(value: number, target: number): number {
  const percent = Math.round((value / target) * 100);
  return value < target ? Math.min(percent, 99) : percent;
}

/** Why an amount can't be stored, or null when it can. Durations are whole minutes. */
export function amountProblem(type: TrackingType, value: number): string | null {
  if (type === "boolean") return value === 0 || value === 1 ? null : "Choose done or not done.";
  if (type === "duration") return Number.isInteger(value) && value >= 0 && value <= MINUTES_PER_DAY ? null : "Use a time between 0 minutes and 24 hours.";
  if (value < 0 || value > COUNT_MAX) return `Use a number from 0 to ${COUNT_MAX.toLocaleString("en-US")}.`;
  return Number(value.toFixed(2)) === value ? null : "Use at most two decimals.";
}

/** One recorded day. A date without one is untracked, which is not zero. */
export type GoalDay = Pick<GoalEntry, "entry_date" | "value">;
