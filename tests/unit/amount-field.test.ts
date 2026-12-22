import { describe, expect, it } from "vitest";

import { durationFrom } from "@/components/shared/amount-field";
import { preferencesSchema } from "@/features/profile/schema";
import { amountProblem } from "@/features/goals/goal";

describe("durationFrom", () => {
  it("adds hours and minutes, and reads an empty part as zero", () => {
    expect([durationFrom("8", "30"), durationFrom("8", ""), durationFrom("", "45"), durationFrom("0", "0")]).toEqual([510, 480, 45, 0]);
  });
  it("never turns a negative, decimal or malformed part into a time the forms accept", () => {
    for (const [hours, minutes] of [["8", "-30"], ["-1", "90"], ["7.5", "0"], ["8", "1.5"], ["1e1", ""], ["8", "x"], ["+8", ""]]) {
      const value = durationFrom(hours, minutes);
      expect(value, `${hours}h ${minutes}m`).toBeNaN();
      expect(amountProblem("duration", value)).not.toBeNull();
      expect(preferencesSchema.safeParse({ name: "Sam", sleepTarget: value, timezone: null }).success).toBe(false);
    }
  });
});
