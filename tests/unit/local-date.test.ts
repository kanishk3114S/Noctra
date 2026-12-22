import { describe, expect, it } from "vitest";

import { formatIsoDate, toLocalIsoDate } from "@/lib/dates/local-date";

describe("local dates", () => {
  it("uses the local calendar day, even just before midnight", () => {
    expect(toLocalIsoDate(new Date(2026, 11, 22, 23, 59))).toBe("2026-12-22");
    expect(toLocalIsoDate(new Date(2026, 0, 5, 0, 0))).toBe("2026-01-05");
  });

  it("formats a calendar date without shifting it", () => {
    expect(formatIsoDate("2026-12-22", { weekday: "long", month: "long", day: "numeric" })).toBe("Tuesday, December 22");
  });
});
