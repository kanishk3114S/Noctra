import { describe, expect, it } from "vitest";

import { dot, nightSpiral, pickNight, rotate, tileAxes, unrotate, viewFacing } from "@/features/moon/night-spiral";

describe("the moon", () => {
  it.each([365, 366])("spaces %i nights evenly without overlaps", (count) => {
    const nights = nightSpiral(count);
    expect(nights).toHaveLength(count);
    for (const [index, night] of nights.entries()) {
      expect(Math.hypot(...night)).toBeCloseTo(1);
      const nearest = Math.max(...nights.filter((_, other) => other !== index).map((other) => dot(night, other)));
      expect(Math.acos(nearest)).toBeGreaterThan(0.13);
    }
  });

  it("finds the night in front after turning to it, whatever the view", () => {
    const nights = nightSpiral(365);
    for (const index of [0, 40, 182, 300, 364]) {
      const view = viewFacing(nights[index]);
      expect(rotate(nights[index], view)[2]).toBeCloseTo(1);
      expect(pickNight(nights, 0, 0, view)).toBe(index);
    }
    expect(pickNight(nights, 0.9, 0.9, { yaw: 0, pitch: 0 })).toBeNull();
  });

  it("undoes a rotation exactly", () => {
    const view = { yaw: 1.1, pitch: -0.4 };
    const [night] = nightSpiral(365).slice(100);
    unrotate(rotate(night, view), view).forEach((value, axis) => expect(value).toBeCloseTo(night[axis]));
  });

  it("lays tiles flat, with north pointing up", () => {
    const night = nightSpiral(365)[180];
    const { east, north } = tileAxes(night);
    expect(dot(east, night)).toBeCloseTo(0);
    expect(dot(north, night)).toBeCloseTo(0);
    expect(north[1]).toBeGreaterThan(0);
  });
});
