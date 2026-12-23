import { describe, expect, it } from "vitest";

import { blockSchema, reportSchema } from "@/features/community/safety";

const commentId = "11111111-1111-4111-8111-111111111111";
const profile = { username: "night_owl", commentId: null };

describe("who is blocked or reported", () => {
  it("is one profile or one comment, never both or neither", () => {
    expect(blockSchema.safeParse(profile).success).toBe(true);
    expect(blockSchema.safeParse({ username: null, commentId }).success).toBe(true);
    for (const target of [{ username: "night_owl", commentId }, { username: null, commentId: null }, { username: "No Such Name", commentId: null }, { username: null, commentId: "1" }, { ...profile, blockerId: commentId }])
      expect(blockSchema.safeParse(target).success, JSON.stringify(target)).toBe(false);
  });
});

describe("a report", () => {
  it("needs a known reason, and trims what was added", () => {
    expect(reportSchema.parse({ ...profile, reason: "spam", details: "  Ads  " }).details).toBe("Ads");
    expect(reportSchema.parse({ ...profile, reason: "spam", details: "  " }).details).toBeNull();
    expect(reportSchema.safeParse({ ...profile, reason: "boring", details: "" }).success).toBe(false);
    expect(reportSchema.safeParse({ ...profile, reason: "spam", details: "x".repeat(501) }).success).toBe(false);
  });
});
