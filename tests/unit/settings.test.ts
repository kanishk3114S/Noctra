import { describe, expect, it } from "vitest";

import { isWrongPassword } from "@/features/auth/messages";
import { changePasswordSchema, deleteAccountSchema } from "@/features/auth/schema";
import { preferencesSchema } from "@/features/profile/schema";

const input = { name: " Sam ", sleepTarget: 450, timezone: null };
const accepts = (change: object) => preferencesSchema.safeParse({ ...input, ...change }).success;

describe("preferences", () => {
  it("trims the name and keeps a missing timezone missing", () => {
    expect(preferencesSchema.parse(input)).toEqual({ name: "Sam", sleepTarget: 450, timezone: null });
  });
  it("takes a target of whole minutes from 1 to 24 hours", () => {
    expect([60, 1440].map((sleepTarget) => accepts({ sleepTarget }))).toEqual([true, true]);
    expect([0, 59, 1441, 450.5, "450", null].map((sleepTarget) => accepts({ sleepTarget }))).toEqual(Array(6).fill(false));
  });
  it("takes real timezone names only", () => {
    expect(["Asia/Kolkata", "Asia/Calcutta", "UTC"].map((timezone) => accepts({ timezone }))).toEqual([true, true, true]);
    expect(["Mars/Base", "+05:30", ""].map((timezone) => accepts({ timezone }))).toEqual([false, false, false]);
  });
  it("refuses an empty or long name, and fields it doesn't know", () => {
    for (const change of [{ name: "  " }, { name: "x".repeat(81) }, { id: "someone" }]) expect(accepts(change)).toBe(false);
  });
});

describe("password forms", () => {
  it("need the current password and a new, different one", () => {
    const valid = { currentPassword: "old-password", newPassword: "new-password" };
    expect(changePasswordSchema.safeParse(valid).success).toBe(true);
    for (const change of [{ currentPassword: "" }, { newPassword: "short" }, { newPassword: "old-password" }]) expect(changePasswordSchema.safeParse({ ...valid, ...change }).success).toBe(false);
    expect(deleteAccountSchema.safeParse({ password: "" }).success).toBe(false);
  });
  it("tell a wrong password from any other failure", () => {
    for (const code of ["INVALID_PASSWORD", "INVALID_EMAIL_OR_PASSWORD", "invalid_credentials"]) expect(isWrongPassword({ code })).toBe(true);
    for (const code of [undefined, "NETWORK_ERROR", "bad_jwt"]) expect(isWrongPassword({ code })).toBe(false);
  });
});
