import { describe, expect, it } from "vitest";

import type { Goal } from "@/db/types";
import { amountProblem, describeTarget, formatAmount, percentOf, targetOf } from "@/features/goals/goal";
import { goalStats } from "@/features/goals/goal-stats";
import { entryInputSchema, goalInputSchema } from "@/features/goals/schema";
import { currentRun, longestRun } from "@/lib/dates/streaks";

const goal = (change: Partial<Goal>): Goal => ({
  id: "g",
  user_id: "u",
  name: "Read",
  description: null,
  icon: "book",
  color: "sea",
  tracking_type: "duration",
  target_value: 30,
  unit: null,
  sort_order: 0,
  archived_at: null,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  ...change,
});
const problems = goal({ tracking_type: "count", target_value: 5, unit: "problems" });
const workout = goal({ tracking_type: "boolean", target_value: null });
const day = (entry_date: string, value: number) => ({ entry_date, value });

describe("amounts", () => {
  it("speaks in the goal's own terms", () => {
    expect(formatAmount(goal({}), 80)).toBe("1h 20m");
    expect(formatAmount(problems, 1234.5)).toBe("1,234.5 problems");
    expect(["problems", "glasses", "pages", "km", "laps"].map((unit) => formatAmount({ ...problems, unit }, 1))).toEqual(["1 problem", "1 glass", "1 page", "1 km", "1 lap"]);
    expect([formatAmount(workout, 1), formatAmount(workout, 0)]).toEqual(["Done", "Not done"]);
    expect([describeTarget(goal({})), describeTarget(problems), describeTarget(workout)]).toEqual(["30m a day", "5 problems a day", "Done or not, each day"]);
    expect(targetOf(workout)).toBe(1);
  });

  it("follows the PRD's completion examples and never claims 100% early", () => {
    expect(percentOf(20, 30)).toBe(67);
    expect(percentOf(4, 5)).toBe(80);
    expect(percentOf(999, 1000)).toBe(99);
    expect(percentOf(6, 5)).toBe(120);
  });

  it("accepts only what each kind of goal can hold", () => {
    expect([0, 1].map((value) => amountProblem("boolean", value))).toEqual([null, null]);
    expect(amountProblem("boolean", 2)).not.toBeNull();
    expect([0, 1440].map((value) => amountProblem("duration", value))).toEqual([null, null]);
    for (const value of [-1, 1441, 1.5, Number.NaN]) expect(amountProblem("duration", value)).not.toBeNull();
    expect([0, 0.1, 2.55, 1_000_000].map((value) => amountProblem("count", value))).toEqual([null, null, null, null]);
    for (const value of [-1, 1_000_001, 2.555, Number.NaN]) expect(amountProblem("count", value)).not.toBeNull();
  });
});

describe("streaks", () => {
  const dates = new Set(["2026-02-27", "2026-02-28", "2026-03-01", "2026-03-04"]);
  it("counts days in a row across months", () => {
    expect(longestRun(dates)).toBe(3);
    expect(longestRun(new Set())).toBe(0);
  });
  it("waits for today only while today can still be reached", () => {
    expect(currentRun(dates, "2026-03-02", true)).toBe(3);
    expect(currentRun(dates, "2026-03-02", false)).toBe(0);
    expect(currentRun(dates, "2026-03-01", false)).toBe(3);
    expect(currentRun(dates, "2026-03-03", true)).toBe(0);
  });
});

describe("goal statistics", () => {
  const values = (...args: Parameters<typeof goalStats>) => goalStats(...args).map(({ value }) => value);

  it("counts recorded days only", () => {
    const days = [day("2026-03-01", 30), day("2026-03-02", 45), day("2026-03-04", 0), day("2026-03-05", 30)];
    expect(values(goal({}), days, "2026-03-05")).toEqual(["30m", "1 day", "2 days", "75%"]);
    expect(goalStats(goal({}), days, "2026-03-05").at(-1)?.basis).toBe("3 of 4 recorded days");
  });
  it("keeps the streak through a partial day but not a recorded miss", () => {
    const before = [day("2026-03-01", 30), day("2026-03-02", 30)];
    expect(values(goal({}), before, "2026-03-03")[1]).toBe("2 days");
    expect(values(goal({}), [...before, day("2026-03-03", 10)], "2026-03-03")[1]).toBe("2 days");
    expect(values(goal({}), [...before, day("2026-03-03", 0)], "2026-03-03")[1]).toBe("0 days");
  });
  it("shows no figures before anything is recorded", () => {
    expect(values(goal({}), [], "2026-03-03")).toEqual([null, null, null, null]);
  });
});

describe("goal input", () => {
  const input = { name: " Read ", description: " ", icon: "book", color: "sea", trackingType: "duration", target: 30, unit: "" };
  it("trims text and turns blanks into nothing", () => {
    expect(goalInputSchema.parse(input)).toMatchObject({ name: "Read", description: null, unit: null });
  });
  it("needs a target except for done or not", () => {
    expect(goalInputSchema.safeParse({ ...input, target: null }).success).toBe(false);
    expect(goalInputSchema.safeParse({ ...input, target: 0 }).success).toBe(false);
    expect(goalInputSchema.safeParse({ ...input, trackingType: "boolean", target: null }).success).toBe(true);
  });
  it("refuses unknown fields, colours and icons", () => {
    for (const change of [{ user_id: "someone" }, { color: "red" }, { icon: "skull" }, { name: "  " }]) expect(goalInputSchema.safeParse({ ...input, ...change }).success).toBe(false);
  });
  it("tells a note left out from a note removed", () => {
    expect(entryInputSchema.parse({ value: 1 })).toEqual({ value: 1 });
    expect(entryInputSchema.parse({ value: 1, note: "" })).toEqual({ value: 1, note: null });
  });
});
