import { describe, expect, it } from "vitest";

import { hasAuthEnv, parseAuthEnv } from "@/lib/env";

const valid = { NEON_AUTH_BASE_URL: "https://ep-test.neonauth.example/neondb/auth", NEON_AUTH_COOKIE_SECRET: "x".repeat(32) };

describe("parseAuthEnv", () => {
  it("accepts a complete configuration", () => {
    expect(parseAuthEnv(valid)).toEqual(valid);
    expect(hasAuthEnv(valid)).toBe(true);
  });

  it("names what is wrong without printing the value", () => {
    const env = { NEON_AUTH_BASE_URL: "not-a-url", NEON_AUTH_COOKIE_SECRET: "too-short-secret" };
    expect(() => parseAuthEnv(env)).toThrow(/NEON_AUTH_BASE_URL, NEON_AUTH_COOKIE_SECRET/);
    expect(() => parseAuthEnv(env)).not.toThrow(/not-a-url|too-short-secret/);
    expect(hasAuthEnv(env)).toBe(false);
  });
});
