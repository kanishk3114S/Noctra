import { describe, expect, it } from "vitest";

import { heatLevel } from "@/components/heatmap/heat-level";
import { formatAxisClock, moveEdge, summarizeNights } from "@/features/sleep/week";

describe("heatLevel", () => {
  it("follows the bands in PRD 6.5 and keeps missing apart from zero", () => {
    expect(heatLevel(null, 100)).toBe(0);
    expect(heatLevel(0, 100)).toBe(1);
    expect(heatLevel(49, 100)).toBe(1);
    expect(heatLevel(50, 100)).toBe(2);
    expect(heatLevel(74, 100)).toBe(2);
    expect(heatLevel(75, 100)).toBe(3);
    expect(heatLevel(89, 100)).toBe(3);
    expect(heatLevel(90, 100)).toBe(4);
    expect(heatLevel(109, 100)).toBe(4);
    expect(heatLevel(110, 100)).toBe(5);
  });
});

describe("moveEdge", () => {
  const night = { start: 330, duration: 480 };

  it("moves one end in 15 minute steps and leaves the other still", () => {
    expect(moveEdge(night, "bedtime", 367)).toEqual({ start: 360, duration: 450 });
    expect(moveEdge(night, "waking", 848)).toEqual({ start: 330, duration: 525 });
  });

  it("keeps the night on the axis and at least an hour long", () => {
    expect(moveEdge(night, "bedtime", -90)).toEqual({ start: 0, duration: 810 });
    expect(moveEdge(night, "bedtime", 2000)).toEqual({ start: 750, duration: 60 });
    expect(moveEdge(night, "waking", 2000)).toEqual({ start: 330, duration: 750 });
    expect(moveEdge(night, "waking", 0)).toEqual({ start: 330, duration: 60 });
  });
});

describe("summarizeNights", () => {
  it("averages bedtimes across midnight", () => {
    const summary = summarizeNights(
      [
        { start: 300, duration: 480 },
        { start: 420, duration: 420 },
      ],
      480,
    );
    expect(summary).toMatchObject({ recorded: 2, totalMinutes: 900, averageMinutes: 450, onTarget: 1, targetShare: 50, bedtimeSpread: 60 });
    expect(formatAxisClock(summary?.averageBedtime ?? 0)).toBe("12:00 AM");
    expect(formatAxisClock(summary?.averageWaking ?? 0)).toBe("7:30 AM");
  });

  it("has nothing to say without recorded nights", () => {
    expect(summarizeNights([], 480)).toBeNull();
  });
});
